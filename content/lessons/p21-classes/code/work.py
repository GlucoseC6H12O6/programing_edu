class TaskRecord:
    def __init__(self, task_id, minutes):
        self.task_id = task_id
        self.minutes = minutes

    def is_in_range(self, low, high):
        return low <= self.minutes <= high

m = TaskRecord("T03", 10.2)
print(m.is_in_range(9.5, 10.5))  # True
