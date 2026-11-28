from datetime import datetime, timezone


async def enrich_event(raw_event: dict) -> dict:
    """Enrich a raw log event with GeoIP, hostname, and metadata."""
    enriched = {}

    # Extract IP fields and add geo placeholder
    for field in ["src_ip", "dest_ip", "source.ip", "destination.ip"]:
        ip = raw_event.get(field)
        if ip:
            enriched[f"{field}_geo"] = {
                "country": "Unknown",
                "city": "Unknown",
                "latitude": None,
                "longitude": None,
            }

    # Hostname lookup placeholder
    host = raw_event.get("host") or raw_event.get("hostname")
    if host:
        enriched["resolved_hostname"] = host

    enriched["enriched_at"] = datetime.now(timezone.utc).isoformat()
    return enriched
