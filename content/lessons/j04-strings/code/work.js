const raw = "  cal-01  ";
const name = raw.trim().toUpperCase().replace("-", "_");
const minutes = 94.234;
const report = `${name} minutes=${minutes.toFixed(2)}`;

console.log(report);
console.log("raw=[" + raw + "]");
console.log(name.length, raw.length);
