const text = '{"id":"T01","minutes":94.2,"note":null}';
const task = JSON.parse(text);

console.log(typeof text, typeof task);
console.log(task.minutes + 1);
console.log(task.note, task.missing);

task.checked = undefined;
task.at = "2026-01-01";
console.log(JSON.stringify(task));
