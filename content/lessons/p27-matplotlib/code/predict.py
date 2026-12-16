import matplotlib.pyplot as plt

plt.plot([1, 2, 3], [25, 40, 15])
plt.title("First")
fig, ax = plt.subplots()
ax.plot([1, 2], [10, 20])
plt.title("Second")
print(len(ax.lines))
print(ax.get_title())
print(plt.gcf() is fig)
