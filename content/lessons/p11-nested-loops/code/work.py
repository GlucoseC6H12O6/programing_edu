days = ["D01", "D02"]
tasks = ["T01", "T02", "T03"]

for day in days:
    print(f"[{day} start]")
    for task in tasks:
        print(f"check {day}-{task}")
    print(f"[{day} complete]")
