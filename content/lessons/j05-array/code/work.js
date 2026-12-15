const tasks = ["T01", "T02", "T03"];

tasks.push("T04");
tasks[1] = "T02-R";
console.log(tasks);
console.log(tasks.length, tasks[tasks.length - 1]);

const firstTwo = tasks.slice(0, 2);
console.log(firstTwo);
console.log(tasks);
