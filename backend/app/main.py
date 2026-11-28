from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import auth, alerts, rules, mitre, assets, health
from app.core.database import engine, Base
from app.core.elasticsearch import es_client, ensure_index
from app.services.detection_scheduler import start_scheduler
from app.services.mitre_seeder import seed_mitre_techniques
from app.api.routes.auth import seed_default_admin


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    await ensure_index()
    await seed_mitre_techniques()
    await seed_default_admin()
    scheduler = start_scheduler()
    yield
    # Shutdown
    scheduler.shutdown()
    await es_client.close()


app = FastAPI(
    title="SIEM Lite API",
    version="1.0.0",
    description="Security Information and Event Management (SIEM) Lite Platform",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router, tags=["health"])
app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(alerts.router, prefix="/api/alerts", tags=["alerts"])
app.include_router(rules.router, prefix="/api/rules", tags=["rules"])
app.include_router(mitre.router, prefix="/api/mitre", tags=["mitre"])
app.include_router(assets.router, prefix="/api/assets", tags=["assets"])
