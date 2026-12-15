const raw = '[{"id":"T01","minutes":"94.2"},{"id":"T02","minutes":"N/A"}]';
const rows = JSON.parse(raw);

const parsed = rows.map((row) => ({
  id: row.id,
  value: Number(row.minutes),
}));

const usable = parsed.filter((row) => Number.isFinite(row.value));

console.log(rows.length, usable.length);
for (const row of usable) {
  console.log(row.id, row.value);
}
console.log(JSON.stringify(usable));
