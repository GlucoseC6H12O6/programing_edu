const tasks = ["T01", "T02", "T03"];
let bodyRuns = 0;
let lastIndex = -1;

for (let index = 0; index < tasks.length; index += 1) {
  bodyRuns = bodyRuns + 1;
  lastIndex = index;
  console.log(index, tasks[index]);
}

console.log("본문", bodyRuns, "회 / 마지막 index", lastIndex);
