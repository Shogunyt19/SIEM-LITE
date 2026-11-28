from elasticsearch import AsyncElasticsearch
from app.core.config import settings

es_client = AsyncElasticsearch([settings.ES_HOST])


async def ensure_index():
    template = {
        "index_patterns": ["logs-*"],
        "template": {
            "settings": {"number_of_shards": 1},
            "mappings": {
                "properties": {
                    "@timestamp": {"type": "date"},
                    "message": {"type": "text"},
                    "host": {
                        "properties": {
                            "name": {"type": "keyword"},
                            "hostname": {"type": "keyword"},
                        }
                    },
                    "log_source": {"type": "keyword"},
                    "event.action": {"type": "keyword"},
                    "process.name": {"type": "keyword"},
                    "process.args": {"type": "text"},
                    "source.ip": {"type": "ip"},
                    "destination.ip": {"type": "ip"},
                    "destination.port": {"type": "integer"},
                }
            },
        },
    }
    try:
        await es_client.indices.put_index_template(name="logs-template", body=template)
    except Exception:
        # Non-fatal if ES not available at startup
        pass
