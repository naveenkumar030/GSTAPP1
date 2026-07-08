import os
from fastapi import APIRouter, HTTPException
from neo4j import GraphDatabase
from dotenv import load_dotenv

router = APIRouter()

# Load env variables from parent directory
load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env"))

NEO4J_URI = os.getenv("NEO4J_URI", "neo4j+s://cb1ca217.databases.neo4j.io")
NEO4J_USERNAME = os.getenv("NEO4J_USERNAME", "cb1ca217")
NEO4J_PASSWORD = os.getenv("NEO4J_PASSWORD", "YTdQZ9KwEh3QkZC4sMXod4m4QkKiWgFnL0_2gT9lV_4")
NEO4J_DATABASE = os.getenv("NEO4J_DATABASE", "cb1ca217")

# Initialize Neo4j driver
try:
    driver = GraphDatabase.driver(NEO4J_URI, auth=(NEO4J_USERNAME, NEO4J_PASSWORD))
except Exception as e:
    print(f"Failed to create Neo4j driver: {e}")
    driver = None

def get_entity_id(entity):
    """Safely get the element_id (Neo4j 5.x+) or id (Neo4j 4.x) from a node/relationship."""
    val = getattr(entity, "element_id", None)
    if val is not None:
        return val
    val = getattr(entity, "id", None)
    if val is not None:
        return str(val)
    return str(hash(entity))

@router.get("/data")
def get_graph_data():
    """
    Exposes Neo4j graph data as a REST API endpoint.
    FastAPI runs standard 'def' (sync) endpoints in an external thread pool, 
    preventing blocking of the main async event loop.
    """
    if not driver:
        raise HTTPException(status_code=500, detail="Neo4j driver is not configured.")

    nodes = {}
    links = []

    try:
        with driver.session(database=NEO4J_DATABASE) as session:
            # Query the database for the first 300 relationships
            result = session.run("MATCH (n)-[r]->(m) RETURN n, r, m LIMIT 300")
            for record in result:
                n = record.get("n")
                m = record.get("m")
                r = record.get("r")

                if n:
                    n_id = get_entity_id(n)
                    if n_id not in nodes:
                        nodes[n_id] = {
                            "id": n_id,
                            "label": list(n.labels)[0] if n.labels else "Unknown",
                            **dict(n.items())
                        }

                if m:
                    m_id = get_entity_id(m)
                    if m_id not in nodes:
                        nodes[m_id] = {
                            "id": m_id,
                            "label": list(m.labels)[0] if m.labels else "Unknown",
                            **dict(m.items())
                        }

                if n and m and r:
                    links.append({
                        "source": get_entity_id(n),
                        "target": get_entity_id(m),
                        "type": r.type,
                        **dict(r.items())
                    })
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Neo4j query error: {str(e)}")

    return {
        "nodes": list(nodes.values()),
        "links": links
    }
