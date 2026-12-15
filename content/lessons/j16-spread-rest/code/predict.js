const first = ["T01", "T02"];
const second = ["T03"];
const all = [...first, ...second];

const original = { id: "T01", minutes: 94.2 };
const updated = { ...original, minutes: 95.1 };
const reversed = { minutes: 95.1, ...original };

console.log(all, first);
console.log(updated.minutes, reversed.minutes);

const source = { details: { status: "PASS" } };
const copy = { ...source };
copy.details.status = "REVIEW";
console.log(source.details.status, copy.details.status);
