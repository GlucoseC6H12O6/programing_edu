import numpy as np

minutes = np.array([
    [25, 40, 15],
    [30, 20, 45],
])
per_day = minutes.sum(axis=1)
per_task = minutes.mean(axis=0)
print(per_day)    # [80 95]
print(per_task)   # [27.5 30.  30. ]
