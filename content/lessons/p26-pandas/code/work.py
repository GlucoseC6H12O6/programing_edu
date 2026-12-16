import pandas as pd

tasks = pd.DataFrame({
    "day": ["D01", "D01", "D02", "D02"],
    "task": ["T01", "T02", "T01", "T03"],
    "minutes": [25, 40, 30, 55],
})
per_day = tasks.groupby("day")["minutes"].sum()
per_task = tasks.groupby("task")["minutes"].mean()
print(per_day["D01"])      # 65
print(per_task["T01"])     # 27.5
