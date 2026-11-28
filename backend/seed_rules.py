import asyncio
import glob
import json
import yaml

from sqlalchemy import select
from app.core.database import AsyncSessionLocal
from app.models.sigma_rule import SigmaRule
from app.services.sigma_translator import sigma_yaml_to_elastic_query


async def seed() -> None:
    created = 0
    async with AsyncSessionLocal() as db:
        for path in sorted(glob.glob("/app/sample_rules/*.yml")):
            with open(path, "r", encoding="utf-8") as f:
                raw = f.read()
            data = yaml.safe_load(raw) or {}
            title = data.get("title", "Unnamed Rule")

            existing = await db.execute(select(SigmaRule).where(SigmaRule.title == title))
            if existing.scalar_one_or_none():
                continue

            query = sigma_yaml_to_elastic_query(raw)
            logsource = data.get("logsource") or {}
            tags = data.get("tags") or []

            rule = SigmaRule(
                title=title,
                description=data.get("description"),
                sigma_yaml=raw,
                elastic_query=json.dumps(query) if query else None,
                severity=data.get("level", "medium"),
                status="active",
                enabled=True,
                author=data.get("author"),
                tags=",".join(tags) if isinstance(tags, list) else str(tags),
                logsource_category=logsource.get("category"),
                logsource_product=logsource.get("product"),
            )
            db.add(rule)
            created += 1

        await db.commit()
    print(f"Seeded {created} new Sigma rules.")


if __name__ == "__main__":
    asyncio.run(seed())
