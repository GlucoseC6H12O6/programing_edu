/**
 * 채점에 쓰는 공용 함수.
 *
 * 채점 기준은 "프로그램이 낸 진짜 stdout"이다. 트레이스의 OUTPUT_APPEND 이벤트는
 * 줄 끝 개행을 잘라 두어서(`end=""`와 `end="\n"`이 같아 보인다) 비교에 쓰면
 * `print("D", end="!")` 같은 문제를 채점할 수 없다. 트레이스 문서의 `meta.stdout`이
 * 계측 없이 돌린 것과 같다고 빌드가 보증하는 값이라 이쪽을 쓴다.
 */

import type { TraceDocument } from "../engine/trace/types.ts";

export type Language = "python" | "javascript";

export interface RunOutcome {
  stdout: string;
  /** 프로그램이 오류로 끝났거나 실행 자체가 실패했을 때의 한 줄 */
  error: string | null;
}

export async function execute(
  language: Language,
  code: string,
  options: { lessonId: string; path: string; onProgress?: (note: string) => void },
): Promise<RunOutcome> {
  try {
    const { traceInBrowser } =
      language === "javascript"
        ? await import("../engine/javascript/runInBrowser.ts")
        : await import("../engine/python/runInBrowser.ts");
    const doc: TraceDocument = await traceInBrowser(code, {
      lessonId: options.lessonId,
      path: options.path,
      onProgress: options.onProgress,
    });
    let error: string | null = null;
    const end = doc.events.findLast((event) => event.type === "PROGRAM_END");
    if (end?.type === "PROGRAM_END" && end.reason === "error") {
      const thrown = doc.events.findLast((event) => event.type === "ERROR_THROW");
      error = thrown?.type === "ERROR_THROW" ? `${thrown.name}: ${thrown.message}` : "오류로 끝났습니다";
    }
    if (doc.meta?.truncated) error ??= "실행이 너무 길어 중간에 멈췄습니다 (무한 반복은 아닌지 확인하세요)";
    const stdout =
      doc.meta?.stdout ??
      doc.events
        .filter((event) => event.type === "OUTPUT_APPEND" && event.stream === "stdout")
        .map((event) => (event.type === "OUTPUT_APPEND" ? `${event.text}\n` : ""))
        .join("");
    return { stdout, error };
  } catch (e) {
    // Python 구문 오류는 Pyodide 내부 트레이스백이 통째로 온다. 마지막 줄이 오류 자체다.
    const lines = (e as Error).message.trim().split("\n");
    return { stdout: "", error: lines[lines.length - 1] ?? "실행 실패" };
  }
}

/** 줄 끝 공백과 끝의 빈 줄만 무시한다. 그 밖의 공백·대소문자는 그대로 비교한다. */
export function lines(text: string): string[] {
  const rows = text.replace(/\r\n?/g, "\n").split("\n").map((row) => row.replace(/\s+$/, ""));
  while (rows.length > 0 && rows[rows.length - 1] === "") rows.pop();
  return rows;
}

export interface LineVerdict {
  mine: string | null;
  want: string | null;
  ok: boolean;
}

export function compare(mine: string, want: string): { pass: boolean; rows: LineVerdict[] } {
  const a = lines(mine);
  const b = lines(want);
  const rows: LineVerdict[] = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const m = a[i] ?? null;
    const w = b[i] ?? null;
    rows.push({ mine: m, want: w, ok: m === w });
  }
  return { pass: rows.every((row) => row.ok), rows };
}

/** 풀이 기록. 브라우저에만 남고 어디로도 보내지 않는다. */
export function remember<T>(key: string, value?: T): T | null {
  try {
    const full = `edu:${key}`;
    if (value !== undefined) localStorage.setItem(full, JSON.stringify(value));
    const raw = localStorage.getItem(full);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
