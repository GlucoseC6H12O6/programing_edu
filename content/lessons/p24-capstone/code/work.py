records = [
    {"task_id": "T01", "minutes": 10.2},
    {"task_id": "T02", "minutes": "N/A"},
    {"task_id": "T03", "minutes": 10.8},
]

review_task_ids = []
invalid_task_ids = []

for record in records:
    value = parse_value(record["minutes"])
    if value is None:
        invalid_task_ids.append(record["task_id"])
        continue
    if classify_value(value, 9.5, 10.5) == "REVIEW":
        review_task_ids.append(record["task_id"])
