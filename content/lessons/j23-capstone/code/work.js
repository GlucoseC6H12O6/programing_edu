function toMinutes(raw) {
  if (raw === null || raw === undefined || raw === "") {
    return null;
  }
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

function summarize(rows, lower = 90.0, upper = 100.0) {
  const parsed = rows.map((row) => ({
    task: row.task,
    value: toMinutes(row.minutes),
  }));

  const valid = parsed.filter((row) => row.value !== null);
  const review = valid.filter((row) => row.value < lower || row.value > upper);
  const total = valid.reduce((sum, row) => sum + row.value, 0);

  return {
    validCount: valid.length,
    invalidCount: parsed.length - valid.length,
    passCount: valid.length - review.length,
    average: valid.length > 0 ? total / valid.length : null,
    reviewTaskIds: review.map((row) => row.task),
    error: null,
  };
}

const rows = [
  { task: "T01", minutes: "94.2" },
  { task: "T02", minutes: "N/A" },
  { task: "T03", minutes: 101.3 },
  { task: "T04", minutes: "" },
];

const summary = summarize(rows);
console.log(summary.validCount, summary.invalidCount, summary.passCount);
console.log(summary.average.toFixed(2));
console.log(summary.reviewTaskIds);
console.log(JSON.stringify(summary));
