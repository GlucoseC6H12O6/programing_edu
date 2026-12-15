import { useEffect, useRef, useState } from "react";

import { CodeEditor } from "./CodeEditor.tsx";
import { compare, execute, remember, type Language, type LineVerdict } from "./grade.ts";

export interface ExerciseTest {
  name: string;
  /** 학습자 코드 뒤에 이어 붙여 실행할 코드. 함수를 호출해 출력하게 한다. */
  append?: string;
  /** 기대하는 stdout */
  expect: string;
  /** true면 틀렸을 때 기대 출력을 보여 주지 않는다 (경계값·숨은 검사) */
  hidden?: boolean;
}

interface Props {
  lessonId: string;
  language: Language;
  path: string;
  starter: string;
  tests: ExerciseTest[];
  solution: string;
  /** 같은 레슨의 문제가 둘이라 저장 칸을 나눈다 (§13 work, §14 exercise) */
  slot?: "exercise" | "work";
  heading?: string;
}

interface Verdict {
  test: ExerciseTest;
  pass: boolean;
  rows: LineVerdict[];
  error: string | null;
}

interface Saved {
  code: string;
  tries: number;
  solved: boolean;
}

/** 정답 보기가 열리기까지 필요한 시도 횟수. 한두 번 해 보고 열리면 읽기만 하고 넘어간다. */
const UNLOCK_AFTER = 2;

/**
 * §14 직접 해보기. 코드를 주지 않고 문제만 주고, 학습자가 짠 코드를 브라우저에서
 * 돌려 출력을 검사한다. 실행 방식은 실행창과 같아서 같은 코드가 같은 결과를 낸다.
 */
export function ExerciseBox({ lessonId, language, path, starter, tests, solution, slot = "exercise", heading = "✎ 직접 짜기" }: Props) {
  const key = `${slot}:${lessonId}`;
  const [code, setCode] = useState(starter);
  const [verdicts, setVerdicts] = useState<Verdict[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [tries, setTries] = useState(0);
  const [solved, setSolved] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const ticket = useRef(0);

  useEffect(() => {
    const saved = remember<Saved>(key);
    if (saved) {
      setCode(saved.code);
      setTries(saved.tries);
      setSolved(saved.solved);
    }
  }, [key]);

  const warm = () => {
    (language === "javascript"
      ? import("../engine/javascript/runInBrowser.ts")
      : import("../engine/python/runInBrowser.ts")
    )
      .then((engine) => engine.warmUp())
      .catch(() => {});
  };

  const grade = async (text: string) => {
    if (busy) return;
    const mine = ++ticket.current;
    setBusy("준비 중…");
    const out: Verdict[] = [];
    for (const test of tests) {
      setBusy(`검사 중 · ${test.name}`);
      const run = await execute(language, test.append ? `${text}\n${test.append}\n` : text, {
        lessonId,
        path,
      });
      const result = compare(run.stdout, test.expect);
      out.push({ test, pass: result.pass && !run.error, rows: result.rows, error: run.error });
      // 앞 검사가 오류로 끝나면 뒤 검사도 같은 이유로 실패한다. 한 번만 알려 준다.
      if (run.error && !test.append) break;
    }
    if (mine !== ticket.current) return;
    const pass = out.length === tests.length && out.every((v) => v.pass);
    const nextTries = tries + 1;
    setVerdicts(out);
    setBusy(null);
    setTries(nextTries);
    setSolved((was) => was || pass);
    remember<Saved>(key, { code: text, tries: nextTries, solved: solved || pass });
  };

  const unlocked = solved || tries >= UNLOCK_AFTER;
  const passed = verdicts?.filter((v) => v.pass).length ?? 0;

  return (
    <div className="grade-box exercise" data-slot={slot} data-state={solved ? "pass" : verdicts ? "fail" : "idle"} onPointerEnter={warm} onFocus={warm}>
      <p className="grade-title">
        <strong>{heading}</strong>
        <span>
          {language === "javascript" ? "JavaScript" : "Python"} · 코드를 쓰고 <b>채점</b>을 누르면 브라우저에서 실행해 검사합니다
          {solved && " · ✅ 통과한 문제"}
        </span>
      </p>

      <CodeEditor
        code={code}
        onChange={(next) => {
          setCode(next);
          remember<Saved>(key, { code: next, tries, solved });
        }}
        language={language}
        onRun={(text) => void grade(text)}
        minRows={8}
        label="내 코드"
      />

      <div className="grade-actions">
        <button type="button" className="grade-go" disabled={!!busy} onClick={() => void grade(code)}>
          {busy ?? "▶ 채점"}
        </button>
        <button
          type="button"
          disabled={!!busy || code === starter}
          onClick={() => {
            setCode(starter);
            setVerdicts(null);
          }}
        >
          처음으로
        </button>
        <button
          type="button"
          disabled={!unlocked}
          onClick={() => setShowSolution((v) => !v)}
          title={unlocked ? "" : `${UNLOCK_AFTER}번 시도하면 열립니다`}
        >
          {showSolution ? "답안 숨기기" : unlocked ? "답안 보기" : `답안 (${Math.min(tries, UNLOCK_AFTER)}/${UNLOCK_AFTER}번 시도 후)`}
        </button>
        <span className="grade-meta">Ctrl/⌘+Enter</span>
      </div>

      {verdicts && (
        <div className="grade-result" role="status" aria-live="polite">
          <p className={solved && passed === tests.length ? "is-ok" : "is-bad"}>
            {passed === tests.length
              ? `✅ 통과 — 검사 ${tests.length}개 모두 맞았습니다.`
              : `❌ 검사 ${tests.length}개 중 ${passed}개 통과`}
          </p>
          <ul className="grade-tests">
            {verdicts.map((v, index) => (
              <li key={index} className={v.pass ? "ok" : "bad"}>
                <p>
                  <span className="grade-mark">{v.pass ? "✓" : "✗"}</span> {v.test.name}
                </p>
                {!v.pass && v.error && <p className="grade-error">{v.error}</p>}
                {!v.pass && !v.error && v.test.hidden && (
                  <p className="grade-note">출력이 기대와 다릅니다. (이 검사의 기대 출력은 공개하지 않습니다)</p>
                )}
                {!v.pass && !v.error && !v.test.hidden && (
                  <ol className="grade-lines">
                    {v.rows.map((row, i) => (
                      <li key={i} className={row.ok ? "ok" : "bad"}>
                        <span className="grade-mark">{row.ok ? "✓" : "✗"}</span>
                        <code>{row.mine ?? "(없음)"}</code>
                        {!row.ok && (
                          <span className="grade-want">
                            기대 <code>{row.want ?? "(없음)"}</code>
                          </span>
                        )}
                      </li>
                    ))}
                  </ol>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {showSolution && (
        <div className="grade-solution">
          <p className="grade-title">
            <strong>예시 답안</strong>
            <span>정답은 하나가 아닙니다. 채점을 통과했다면 내 코드도 맞습니다.</span>
          </p>
          <pre>
            <code>{solution}</code>
          </pre>
        </div>
      )}
    </div>
  );
}
