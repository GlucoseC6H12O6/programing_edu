import numpy as np

minutes = np.array([25, 40, 15, 60])
doubled = minutes * 2
window = minutes[1:3]
window[0] = 99
long_tasks = minutes[minutes > 30]
print(minutes)
print(doubled)
print(long_tasks)
