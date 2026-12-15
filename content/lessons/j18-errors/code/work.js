function readTaskDuration(row) {
  if (row === null || row === undefined) {
    throw new TypeError("행이 없습니다");
  }
  const value = Number(row.minutes);
  if (!Number.isFinite(value)) {
    throw new RangeError(`숫자가 아닙니다: ${row.minutes}`);
  }
  return value;
}

const rows = [
  { id: "T01", minutes: "94.2" },
  { id: "T02", minutes: "N/A" },
  null,
];

let ok = 0;
const failures = [];

for (const row of rows) {
  try {
    const value = readTaskDuration(row);
    ok = ok + 1;
    console.log("OK", value);
  } catch (error) {
    failures.push(error.name);
  }
}

console.log("성공", ok, "실패", failures);
