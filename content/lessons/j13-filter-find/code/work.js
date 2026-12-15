const tasks = [
  { id: "T01", minutes: 94.2 },
  { id: "T02", minutes: 101.3 },
  { id: "T03", minutes: 96.0 },
];

const passed = tasks.filter((task) => task.minutes <= 100.0);
const firstHigh = tasks.find((task) => task.minutes > 100.0);

console.log("기준 이내:", passed.length, "개");
for (const task of passed) {
  console.log(" ", task.id, task.minutes);
}

if (firstHigh) {
  console.log("첫 초과:", firstHigh.id, firstHigh.minutes);
} else {
  console.log("초과 없음");
}
