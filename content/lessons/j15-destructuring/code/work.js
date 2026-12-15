const tasks = [
  { id: "T01", minutes: 94.2 },
  { id: "T02", minutes: 101.3, status: "FAIL" },
];

function label({ id, minutes, status = "UNKNOWN" }) {
  return `${id}:${minutes}:${status}`;
}

for (const task of tasks) {
  console.log(label(task));
}

const [first, second] = tasks;
console.log(first.id, second.id);
