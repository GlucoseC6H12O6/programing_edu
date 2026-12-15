class Day {
  constructor(id) {
    this.id = id;
    this.tasks = [];
  }

  record(taskId, minutes) {
    this.tasks.push({ id: taskId, minutes });
    return this.tasks.length;
  }

  summary(limit) {
    const high = this.tasks.filter((task) => task.minutes > limit);
    return `${this.id}: 할 일 ${this.tasks.length}개 중 초과 ${high.length}개`;
  }
}

const day = new Day("D01");
console.log(day.record("T01", 94.2));
console.log(day.record("T02", 101.3));
console.log(day.record("T03", 96.0));
console.log(day.summary(100.0));
