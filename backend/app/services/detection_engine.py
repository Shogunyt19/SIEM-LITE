import json
import logging
import uuid
from datetime import datetime, timezone, timedelta

from sqlalchemy import select, and_

from app.core.database import AsyncSessionLocal
from app.core.elasticsearch import es_client
from app.models.sigma_rule import SigmaRule
from app.models.alert import Alert
from app.services.enrichment import enrich_event
from app.services.sigma_translator import extract_mitre_from_sigma

logger = logging.getLogger(__name__)


async def get_active_rules(db):
    result = await db.execute(
        select(SigmaRule).where(
            and_(SigmaRule.enabled == True, SigmaRule.elastic_query.isnot(None))
        )
    )
    return result.scalars().all()


async def maybe_create_alert(db, rule: SigmaRule, source: dict, es_doc_id: str | None = None):
    """Create an alert if one doesn't already exist for this rule+doc in the last hour."""
    es_doc_id = es_doc_id or source.get("_id") or source.get("id") or str(uuid.uuid4())

    # Dedup check: same rule and es_doc_id in last hour
    one_hour_ago = datetime.now(timezone.utc) - timedelta(hours=1)
    existing = await db.execute(
        select(Alert).where(
            and_(
                Alert.rule_id == rule.id,
                Alert.es_doc_id == es_doc_id,
                Alert.created_at >= one_hour_ago,
            )
        )
    )
    if existing.scalar_one_or_none() is not None:
        return

    # Enrich the event
    enrichment = await enrich_event(source)

    # Extract MITRE techniques
    mitre_techs = extract_mitre_from_sigma(rule.sigma_yaml)
    mitre_str = ",".join(mitre_techs) if mitre_techs else None

    alert = Alert(
        id=uuid.uuid4(),
        rule_id=rule.id,
        rule_title=rule.title,
        severity=rule.severity,
        status="open",
        source_event=source,
        enrichment=enrichment,
        es_doc_id=es_doc_id,
        mitre_techniques=mitre_str,
    )
    db.add(alert)
    await db.commit()
    logger.info(f"Created alert for rule '{rule.title}'")


async def run_detection_cycle():
    """Main detection loop: fetch active rules, run against ES, create alerts."""
    logger.info("Starting detection cycle")
    try:
        async with AsyncSessionLocal() as db:
            rules = await get_active_rules(db)
            logger.info(f"Running detection for {len(rules)} active rules")
            for rule in rules:
                try:
                    query = json.loads(rule.elastic_query)
                    resp = await es_client.search(
                        index="logs-*",
                        query=query,
                        size=100,
                        sort=[{"@timestamp": "desc"}],
                    )
                    hits = resp["hits"]["hits"]
                    for hit in hits:
                        await maybe_create_alert(db, rule, hit["_source"], es_doc_id=hit.get("_id"))
                except Exception as e:
                    logger.error(f"Detection error for rule {rule.id} ({rule.title}): {e}")
    except Exception as e:
        logger.error(f"Detection cycle failed: {e}")
    logger.info("Detection cycle complete")
