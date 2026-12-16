import pandas as pd

tasks = pd.DataFrame({
    "day": ["D01", "D01", "D02", "D02"],
    "task": ["T01", "T02", "T01", "T03"],
    "minutes": [25, 40, 30, 55],
})
tasks["hours"] = tasks["minutes"] / 60
long_tasks = tasks[tasks["minutes"] > 30]
per_day = tasks.groupby("day")["minutes"].sum()
print(long_tasks.shape)
print(per_day["D02"])
print(list(long_tasks.index))
