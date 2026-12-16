import matplotlib.pyplot as plt

days = ["D01", "D02", "D03"]
total = [65, 85, 40]
fig, ax = plt.subplots()
ax.bar(days, total)
ax.set_title("Daily minutes")
ax.set_ylabel("minutes")
print(len(ax.patches))     # 3
print(ax.get_ylabel())     # minutes
