class Task {
  constructor(id, minutes) {
    this.id = id;
    this.minutes = minutes;
    this.status = "UNKNOWN";
  }

  judge(limit) {
    this.status = this.minutes > limit ? "HIGH" : "PASS";
    return this.status;
  }

  label() {
    return `${this.id}:${this.status}`;
  }
}

const first = new Task("T01", 94.2);
const second = new Task("T02", 101.3);

console.log(first.judge(100.0), second.judge(100.0));
console.log(first.label(), second.label());
console.log(first === second, first.judge === second.judge);
