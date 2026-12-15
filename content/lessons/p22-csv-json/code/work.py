def clean_row(row):
    raw_minutes = row["minutes"].strip()
    minutes = None if raw_minutes in {"", "N/A"} else float(raw_minutes)
    return {
        "day_id": row["day_id"].strip(),
        "task_id": row["task_id"].strip(),
        "minutes": minutes,
    }
