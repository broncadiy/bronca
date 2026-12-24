from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import DataError

from app.config import settings
from app.routers import auth, users

# The schema is managed by Alembic migrations (`alembic upgrade head`), not created at startup.
app = FastAPI(title="Bronca API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(auth.router)
app.include_router(users.router)


@app.exception_handler(DataError)
def invalid_data(_request: Request, _error: DataError) -> JSONResponse:
    """Values PostgreSQL can't store, such as NUL characters or huge ids: the request's fault, not a crash."""
    return JSONResponse({"detail": "Dades no vàlides"}, status.HTTP_422_UNPROCESSABLE_CONTENT)


@app.get("/health")
def health() -> dict[str, str]:
    """For uptime pings: answers without touching the database, so pings don't keep it awake."""
    return {"status": "ok"}
