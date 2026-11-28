# SIEM Lite

A self-hosted Security Information and Event Management (SIEM) platform for log ingestion, Sigma-based threat detection, and alert triage.

## Stack

- **Ingestion**: Filebeat
- **Log Store**: Elasticsearch 8.13
- **Relational DB**: PostgreSQL 15 (rules, alerts, assets, users, MITRE ATT&CK mappings)
- **Backend / Detection Engine**: FastAPI (Python 3.11) + APScheduler
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS

## Quick Start

```bash
docker compose up -d
```

Wait ~30–45 seconds for Elasticsearch and PostgreSQL to initialize.

- **Dashboard**: `http://localhost:5173` (`admin@siem.local` / `Admin1234!`)
- **API Docs**: `http://localhost:8000/docs`
- **Kibana (optional)**: `docker compose --profile kibana up -d kibana` (`http://localhost:5601`)

### Seed Built-in Sigma Rules (First Run)

```bash
docker compose exec backend python3 /app/seed_rules.py
```

### Trigger Detection Manually

The scheduler runs every 2 minutes by default (`DETECTION_INTERVAL_SECONDS=120`). To run a cycle immediately:

```bash
docker compose exec backend python3 /app/run_detection.py
```

## Project Layout

```
siem-lite/
├── backend/
│   ├── app/
│   │   ├── api/routes/       # Auth, alerts, rules, MITRE, assets, health
│   │   ├── core/             # Config, async DB, Elasticsearch client, JWT/bcrypt
│   │   ├── models/           # SQLAlchemy 2.0 models
│   │   ├── schemas/          # Pydantic v2 schemas
│   │   └── services/         # Sigma->ES translator, detection engine, enrichment
│   ├── sample_rules/         # 10 Sigma YAML rules
│   ├── seed_rules.py
│   └── run_detection.py
├── frontend/                 # React + TypeScript dashboard
├── filebeat/filebeat.yml     # Filebeat log shipping config
├── postgres/init/01_schema.sql
├── logs/sample/              # Sample syslog, nginx, and CloudTrail logs
└── docker-compose.yml
```

## Adding Logs

Drop `.log` or `.json` files into `./logs/`. Filebeat ships them to `logs-YYYY.MM.DD` in Elasticsearch, and active Sigma rules will evaluate them on the next detection cycle.

## Common Commands

```bash
make up          # Start stack
make down        # Stop stack (preserves DB/ES volumes)
make logs        # Follow container logs
make es-indices  # List Elasticsearch indices
make clean       # Stop stack and remove volumes
```
