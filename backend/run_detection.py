import asyncio
import json
from sqlalchemy import select
from app.core.database import AsyncSessionLocal
from app.models.sigma_rule import SigmaRule
from app.services.sigma_translator import sigma_yaml_to_elastic_query
from app.services.detection_engine import run_detection_cycle


async def main() -> None:
    # Recompile all rules with the latest translator
    async with AsyncSessionLocal() as db:
        result = await db.execute(select(SigmaRule))
        rules = result.scalars().all()
        for rule in rules:
            q = sigma_yaml_to_elastic_query(rule.sigma_yaml)
            if q:
                rule.elastic_query = json.dumps(q)
        await db.commit()
    await run_detection_cycle()
    print("Detection cycle finished!")


if __name__ == "__main__":
    asyncio.run(main())
