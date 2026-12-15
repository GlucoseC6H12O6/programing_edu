class TaskCounter:
    def __init__(self, name):
        self.name = name
        self.count = 0

    def run(self):
        self.count += 1

task_a = TaskCounter("T01")
task_b = TaskCounter("T02")
task_a.run()
task_a.run()
task_b.run()
print(task_a.count, task_b.count)
