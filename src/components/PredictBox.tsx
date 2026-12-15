import { useEffect, useState } from "react";

import { compare, remember, type LineVerdict } from "./grade.ts";

interface Props {
  lessonId: string;
  /** 트레이스의 meta.stdout. 줄바꿈까지 포함한 진짜 출력 */
  expected: string;
}

interface Saved {
  answer: string;
  tries: number;
  solved: boolean;
}

/**
 * §8 예측 입력 상자.
 *
 * 이 교재의 방법은 "예측 → Step → 관찰"인데, 예측을 머릿속에만 두면 건너뛰어도
 * 아무 일이 없다. 적어서 채점받게 하면 틀린 예측이 "어디서 생각이 어긋났는지"를
 * 보여 주고, 그 뒤의 단계 실행이 정답 확인이 아니라 원인 찾기가 된다.
 *
 * 정답은 처음엔 가리고 줄마다 맞고 틀림만 알려 준다. 곧바로 정답을 보여 주면
 * 다시 적는 것만으로 통과해 버린다.
 */
export function PredictBox({ lessonId, expected }: Props) {
  const key = `predict:${lessonId}`;
  const [answer, setAnswer] = useState("");
  const [tries, setTries] = useState(0);
  const [solved, setSolved] = useState(false);
  const [rows, setRows] = useState<LineVerdict[] | null>(null);
  const [reveal, setReveal] = useState(false);

  useEffect(() => {
    const saved = remember<Saved>(key);
    if (saved) {
      setAnswer(saved.answer);
      setTries(saved.tries);
      setSolved(saved.solved);
      if (saved.solved) setRows(compare(saved.answer, expected).rows);
    }
  }, [key, expected]);

  const grade = () => {
    const result = compare(answer, expected);
    const nextTries = tries + 1;
    setRows(result.rows);
    setTries(nextTries);
    setSolved(result.pass);
    remember<Saved>(key, { answer, tries: nextTries, solved: result.pass });
  };

  const wantCount = expected.replace(/\n+$/, "").split("\n").length;
  const showWant = solved || reveal;

  return (
    <div className="grade-box" data-state={solved ? "pass" : rows ? "fail" : "idle"}>
      <p className="grade-title">
        <strong>✍ 내 예측</strong>
        <span>실행하기 전에 출력을 적고 채점해 보세요. 줄바꿈과 공백까지 그대로 비교합니다.</span>
      </p>
      <textarea
        className="grade-input"
        value={answer}
        rows={Math.min(10, Math.max(4, wantCount + 1))}
        spellCheck={false}
        placeholder={"출력될 내용을 한 줄씩 적으세요\n(출력이 없다면 비워 두고 채점)"}
        onChange={(e) => setAnswer(e.target.value)}
      />
      <div className="grade-actions">
        <button type="button" className="grade-go" onClick={grade}>
          채점
        </button>
        {tries > 0 && !solved && !reveal && (
          <button type="button" onClick={() => setReveal(true)}>
            정답 보기
          </button>
        )}
        {tries > 0 && <span className="grade-meta">{tries}번째 시도</span>}
      </div>

      {rows && (
        <div className="grade-result" role="status" aria-live="polite">
          <p className={solved ? "is-ok" : "is-bad"}>
            {solved
              ? tries === 1
                ? "🎉 한 번에 맞혔습니다. 아래 단계 실행으로 그 이유를 한 사건씩 확인하세요."
                : "✅ 맞았습니다. 처음 예측과 무엇이 달랐는지 단계 실행에서 확인해 보세요."
              : `❌ 다릅니다 — 줄별 결과를 보고 다시 적어 보세요.${
                  rows.filter((r) => r.mine !== null).length !== wantCount ? " (줄 수도 확인해 보세요)" : ""
                }`}
          </p>
          <ol className="grade-lines">
            {rows.map((row, index) => (
              <li key={index} className={row.ok ? "ok" : "bad"}>
                <span className="grade-mark">{row.ok ? "✓" : "✗"}</span>
                <code>{row.mine ?? "(없음)"}</code>
                {!row.ok && showWant && (
                  <span className="grade-want">
                    정답 <code>{row.want ?? "(없음)"}</code>
                  </span>
                )}
              </li>
            ))}
          </ol>
          {!solved && showWant && (
            <p className="grade-note">
              이제 단계 실행을 <kbd>Step</kbd>으로 따라가며 어느 줄에서 생각이 달랐는지 찾아 보세요.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
