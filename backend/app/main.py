import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select

from app.config import get_settings
from app.database import engine, Base, AsyncSessionLocal
from app.models.enums import UserRole
from app.models.user import User
from app.utils.security import hash_password

# Import all models so Base.metadata knows about them
from app.models import user, project, request, task, submission  # noqa: F401

from app.routers import auth, users, projects, requests, tasks, submissions

settings = get_settings()
logger = logging.getLogger(__name__)


async def seed_admin():
    """Create the initial admin user if it doesn't exist."""
    async with AsyncSessionLocal() as session:
        result = await session.execute(
            select(User).where(User.email == settings.ADMIN_EMAIL)
        )
        if result.scalar_one_or_none() is None:
            admin = User(
                email=settings.ADMIN_EMAIL,
                password_hash=hash_password(settings.ADMIN_PASSWORD),
                full_name="System Admin",
                role=UserRole.ADMIN,
            )
            session.add(admin)
            await session.commit()
            logger.info("Admin user seeded: %s", settings.ADMIN_EMAIL)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: create tables and seed admin
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    await seed_admin()
    logger.info("Application started.")
    yield
    # Shutdown
    await engine.dispose()
    logger.info("Application shut down.")


app = FastAPI(
    title="Marketplace Project Workflow System",
    description="Role-based project marketplace where buyers create projects and problem solvers execute them.",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL, "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount routers under /api prefix
app.include_router(auth.router, prefix="/api")
app.include_router(users.router, prefix="/api")
app.include_router(projects.router, prefix="/api")
app.include_router(requests.router, prefix="/api")
app.include_router(tasks.router, prefix="/api")
app.include_router(submissions.router, prefix="/api")


@app.get("/api/health", tags=["Health"])
async def health_check():
    return {"status": "healthy", "version": "1.0.0"}
