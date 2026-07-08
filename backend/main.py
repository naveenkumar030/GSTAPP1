import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import auth, graph, reconciliation, dashboard, fraud

app = FastAPI(title="GST ReconGraph Backend", version="2.0.0")

# ── CORS — allow React dev server (Vite) and any origin ───────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── API Routers ────────────────────────────────────────────────────────────────
app.include_router(auth.router,           prefix="/api/auth",           tags=["auth"])
app.include_router(graph.router,          prefix="/api/graph",          tags=["graph"])
app.include_router(reconciliation.router, prefix="/api/reconciliation", tags=["reconciliation"])
app.include_router(dashboard.router,      prefix="/api/dashboard",      tags=["dashboard"])
app.include_router(fraud.router,          prefix="/api/fraud",          tags=["fraud"])


@app.get("/")
async def root():
    return {
        "message": "GST ReconGraph API is running.",
        "docs":    "/docs",
        "version": "2.0.0",
    }


@app.get("/health")
async def health():
    return {"status": "ok"}
