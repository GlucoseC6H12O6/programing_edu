const task = { id: "T01", minutes: 94.2, passed: true };
const field = "passed";

console.log(task.field);
console.log(task[field]);

task.minutes = 95.1;
task.retested = true;

console.log(task);
console.log(task.note);
