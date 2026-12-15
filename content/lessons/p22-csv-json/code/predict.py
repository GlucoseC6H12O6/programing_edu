import json

text = '[{"task_id": "T01", "minutes": 25}, {"task_id": "T02", "minutes": null}]'
data = json.loads(text)
print(type(data).__name__)
print(type(data[0]).__name__)
print(data[1]["minutes"] is None)
