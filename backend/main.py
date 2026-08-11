from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.database.database import Base, engine
from backend.models.lead import Lead
from backend.routes.leads import router as leads_router
from backend.routes.ai import router as ai_router

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="RawCraft AI Agent API",
    description="Backend API for the RawCraft lead-generation assistant.",
    version="1.0.0",
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(ai_router)
app.include_router(leads_router)


@app.get("/")
def root():
    return {
        "message": "RawCraft AI Agent is running",
        "status": "success",
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
    }