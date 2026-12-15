hours = [0.010, 0.012, -0.001]
minutes = []

for value in hours:
    converted = value * 60
    if converted >= 0:
        minutes.append(converted)

print(minutes)  # [0.6, 0.72]
