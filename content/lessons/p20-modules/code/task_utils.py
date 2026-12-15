# task_utils.py
DEFAULT_MINUTES = 30

def is_short_task(minutes):
    return minutes <= DEFAULT_MINUTES
