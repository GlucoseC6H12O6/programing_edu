const tasks = [
  { id: "T01", minutes: 94.2, status: "PASS" },
  { id: "T02", minutes: 101.3, status: "FAIL" },
  { id: "T03", minutes: 96.0, status: "PASS" },
];

const total = tasks.reduce((sum, task) => sum + task.minutes, 0);
const average = total / tasks.length;

const counts = tasks.reduce((acc, task) => {
  acc[task.status] = (acc[task.status] ?? 0) + 1;
  return acc;
}, {});

console.log("합계", total.toFixed(1), "평균", average.toFixed(2));
console.log(counts);
