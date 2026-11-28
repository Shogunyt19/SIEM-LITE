.PHONY: up down logs seed-rules ps clean

up:
	docker compose up -d

down:
	docker compose down

logs:
	docker compose logs -f

ps:
	docker compose ps

clean:
	docker compose down -v --remove-orphans

seed-logs:
	@echo "Copying sample logs to ./logs/sample..."
	@ls logs/sample/

backend-shell:
	docker compose exec backend bash

es-health:
	curl -s http://localhost:9200/_cluster/health | python3 -m json.tool

es-indices:
	curl -s http://localhost:9200/_cat/indices?v

reset-db:
	docker compose exec postgres psql -U siem -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"
	docker compose restart backend
