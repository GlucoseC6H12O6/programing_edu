def correct_value(raw_value, offset):
    corrected = raw_value + offset
    return corrected

duration = correct_value(10.2, 0.3)
print(duration)  # 10.5
