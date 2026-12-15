const tasks = [
  { id: "T01", minutes: 94.2 },
  { id: "T02", minutes: 101.3 },
];

const toLabel = (task) => ({
  id: task.id,
  label: `${task.id}:${task.minutes}`,
});

const labels = tasks.map(toLabel);
console.log(labels);
console.log(labels[0].label);
