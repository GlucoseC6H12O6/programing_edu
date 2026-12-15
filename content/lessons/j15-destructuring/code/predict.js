const limits = [90.0, 100.0];
const [lower, upper] = limits;

const task = { id: "T01", minutes: 94.2, note: null };
const { id: taskId, minutes, status = "UNKNOWN", note = "-" } = task;

console.log(lower, upper);
console.log(taskId, minutes, status, note);
console.log(task.id, task.status);
