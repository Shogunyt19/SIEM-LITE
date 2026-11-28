from apscheduler.schedulers.asyncio import AsyncIOScheduler
from app.services.detection_engine import run_detection_cycle
from app.core.config import settings


def start_scheduler() -> AsyncIOScheduler:
    scheduler = AsyncIOScheduler()
    scheduler.add_job(
        run_detection_cycle,
        "interval",
        seconds=settings.DETECTION_INTERVAL_SECONDS,
        id="detection_cycle",
        replace_existing=True,
    )
    scheduler.start()
    return scheduler
