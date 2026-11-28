from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text

from app.core.database import get_db
from app.core.elasticsearch import es_client

router = APIRouter()


@router.get("/health")
async def health(db: AsyncSession = Depends(get_db)):
    db_ok = False
    es_ok = False
    try:
        await db.execute(text("SELECT 1"))
        db_ok = True
    except Exception:
        pass
    try:
        await es_client.ping()
        es_ok = True
    except Exception:
        pass
    return {"status": "ok", "db": db_ok, "elasticsearch": es_ok}
