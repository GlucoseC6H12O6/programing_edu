const minutes = 104.3;
let status;

if (minutes < 90.0) {
  status = "LOW";
} else if (minutes <= 100.0) {
  status = "PASS";
} else {
  status = "HIGH";
}

const label = status === "PASS" ? "OK" : "REVIEW";
console.log(minutes, status, label);
