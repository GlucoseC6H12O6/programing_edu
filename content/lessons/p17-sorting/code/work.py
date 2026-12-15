records = [
    {"task": "T01", "value": 10.1},
    {"task": "T02", "value": 10.8},
    {"task": "T03", "value": 9.7},
]
highest_first = sorted(records, key=lambda r: r["value"], reverse=True)
