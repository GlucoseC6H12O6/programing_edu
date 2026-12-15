const calendar = "CAL-01";
let taskCount = 25;
let lastError = null;

taskCount = taskCount - 1;
lastError = "TIME_CONFLICT";

console.log(calendar, taskCount, lastError);
console.log(typeof calendar, typeof taskCount, typeof lastError);
