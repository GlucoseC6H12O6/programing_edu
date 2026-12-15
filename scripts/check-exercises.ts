/**
 * §14 연습문제 검증.
 *
 *   node --experimental-strip-types scripts/check-exercises.ts
 *
 * 레슨마다 `exercise.yaml`을 읽어 다음을 확인한다.
 *   1. `solution`이 모든 검사(`tests`)를 통과한다 — 기대 출력이 틀렸거나 답안이
 *      틀린 문제는 학습자가 맞게 짜도 틀렸다고 나온다.
 *   2. `starter`는 통과하지 못한다 — 시작 코드가 이미 정답이면 문제가 아니다.
 *   3. 모든 레슨에 문제가 있다.
 *
 * 비교 규칙은 브라우저의 채점(src/components/grade.ts)과 같다: 줄 끝 공백과 끝의
 * 빈 줄만 무시한다. 실행은 진짜 python3 / node로 한다.
 */

import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { load as parseYaml } from "js-yaml";

const LESSONS_DIR = join(import.meta.dirname, "..", "content", "lessons");

interface Exercise {
  task: string;
  starter: string;
  tests: { name: string; append?: string; expect: string; hidden?: boolean }[];
  solution: string;
}

const lines = (text: string) => {
  const rows = text.replace(/\r\n?/g, "\n").split("\n").map((row) => row.replace(/\s+$/, ""));
  while (rows.length > 0 && rows[rows.length - 1] === "") rows.pop();
  return rows;
};
const same = (a: string, b: string) => JSON.stringify(lines(a)) === JSON.stringify(lines(b));

function run(language: string, code: string): { stdout: string; failed: boolean; stderr: string } {
  const dir = mkdtempSync(join(tmpdir(), "exercise-"));
  try {
    const file = join(dir, language === "python" ? "main.py" : "main.js");
    writeFileSync(file, code);
    const result = spawnSync(language === "python" ? "python3" : "node", [file], {
      cwd: dir,
      encoding: "utf8",
      timeout: 10_000,
    });
    return { stdout: result.stdout ?? "", failed: result.status !== 0, stderr: result.stderr ?? "" };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

let problems = 0;
const fail = (id: string, message: string) => {
  problems += 1;
  console.error(`✗ ${id}: ${message}`);
};

const dirs = readdirSync(LESSONS_DIR, { withFileTypes: true }).filter((entry) => entry.isDirectory());
let checked = 0;

for (const dir of dirs) {
  const id = dir.name;
  const meta = parseYaml(readFileSync(join(LESSONS_DIR, id, "meta.yaml"), "utf8")) as { track: string };
  for (const file of ["exercise.yaml", "work.yaml"]) {
  const path = join(LESSONS_DIR, id, file);
  if (!existsSync(path)) {
    fail(id, `${file}이 없습니다`);
    continue;
  }
  const exercise = parseYaml(readFileSync(path, "utf8")) as Exercise;
  for (const key of ["task", "starter", "solution"] as const) {
    if (typeof exercise[key] !== "string" || !exercise[key].trim() && key !== "starter") {
      fail(id, `${key}가 비어 있습니다`);
    }
  }
  if (!Array.isArray(exercise.tests) || exercise.tests.length === 0) {
    fail(id, "tests가 비어 있습니다");
    continue;
  }

  const build = (user: string, test: Exercise["tests"][number]) =>
    test.append ? `${user}\n${test.append}\n` : user;

  let starterPasses = true;
  for (const test of exercise.tests) {
    const solved = run(meta.track, build(exercise.solution, test));
    if (solved.failed) fail(id, `답안이 오류로 끝남 [${test.name}]: ${solved.stderr.trim().split("\n").pop()}`);
    else if (!same(solved.stdout, test.expect)) {
      fail(id, `답안 출력이 기대와 다름 [${test.name}]\n  기대: ${JSON.stringify(lines(test.expect))}\n  실제: ${JSON.stringify(lines(solved.stdout))}`);
    }
    const started = run(meta.track, build(exercise.starter, test));
    if (started.failed || !same(started.stdout, test.expect)) starterPasses = false;
  }
  if (starterPasses) fail(id, "시작 코드가 이미 모든 검사를 통과합니다");
  checked += 1;
  }
}

console.log(`${checked}/${dirs.length}개 레슨의 문제를 확인했습니다.`);
if (problems > 0) {
  console.error(`${problems}개 문제`);
  process.exit(1);
}
