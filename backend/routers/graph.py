import os
from fastapi import APIRouter, HTTPException
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv

router = APIRouter()

# Load env variables
load_dotenv(os.path.join(os.path.dirname(__file__), "..", "..", ".env"))

MONGODB_URI = os.getenv("MONGODB_URI")
if not MONGODB_URI:
    raise ValueError("MONGODB_URI is not set")

client = AsyncIOMotorClient(
    MONGODB_URI,
    tlsAllowInvalidCertificates=True,
    tlsAllowInvalidHostnames=True,
    serverSelectionTimeoutMS=30000,
)
try:
    db = client.get_default_database()
except Exception:
    db = client.get_database("gstrecounciliation_user")

recon_results_col = db.reconciliation_results

@router.get("/data")
async def get_graph_data():
    """
    Exposes graph data generated dynamically from the uploaded reconciliation results.
    Instead of pulling from the existing 150k nodes in Neo4j, this guarantees
    we only visualize the data the user just uploaded.
    """
    nodes = {}
    links = []
    
    # Fetch uploaded reconciliation data
    cursor = recon_results_col.find({})
    results = await cursor.to_list(length=2000)
    
    if not results:
        return {"nodes": [], "links": []}
        
    # Create the central node for the User's Company
    main_company_id = "USER_COMPANY"
    nodes[main_company_id] = {
        "id": main_company_id,
        "label": "Taxpayer",
        "name": "My Company (Buyer)"
    }
    
    for r in results:
        supplier_id = r.get("gstin") or "UNKNOWN_GSTIN"
        invoice_id = r.get("id") or "UNKNOWN_INV"
        score = r.get("score", 0)
        status = r.get("status", "")
        
        # Add Supplier Node
        if supplier_id not in nodes:
            nodes[supplier_id] = {
                "id": supplier_id,
                "label": "HighRisk" if score >= 70 else "Taxpayer",
                "name": r.get("supplier", supplier_id),
                "riskScore": score
            }
            
        # Add Invoice Node
        if invoice_id not in nodes:
            nodes[invoice_id] = {
                "id": invoice_id,
                "label": "Invoice",
                "name": invoice_id,
                "status": status,
                "diff": r.get("diff", 0)
            }
            
        # Add Links (Supplier -[ISSUED]-> Invoice -[BILLED_TO]-> User Company)
        links.append({
            "source": supplier_id,
            "target": invoice_id,
            "type": "ISSUED"
        })
        links.append({
            "source": invoice_id,
            "target": main_company_id,
            "type": "BILLED_TO"
        })
        
    return {
        "nodes": list(nodes.values()),
        "links": links
    }


