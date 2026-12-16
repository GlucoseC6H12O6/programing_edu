import { useCallback, useEffect, useRef, useState } from "react";

import { CodeEditor } from "./CodeEditor.tsx";
import type { OutputEntry, TraceDocument } from "../engine/trace/types.ts";

/** 서버에서 레슨 트레이스의 소스 부분만 뽑아 넘긴 것. 이벤트 배열은 싣지 않는다. */
export interface PracticeSource {
  id: string;
  label: string;
  lessonId: string;
  language: "python" | "javascript";
  path: string;
  code: string;
  modules: Record<string, string>;
  files?: Record<string, string>;
}

type Result =
  | { kind: "idle" }
  | { kind: "running"; note: string }
  | { kind: "done"; output: OutputEntry[]; events: number; error: { name: string; message: string } | null; truncated: boolean }
  | { kind: "failed"; message: string };

/** 교재 본문의 코드 블록이 "실습창에서 실행" 버튼을 누를 때 보내는 이벤트 이름 */
export const PRACTICE_LOAD = "practice:load";
export const PRACTICE_WARM = "practice:warm";

export function PracticePane({ sources }: { sources: PracticeSource[] }) {
  const [active, setActive] = useState(0);
  const source = sources[active]!;
  const [code, setCode] = useState(source.code);
  const [result, setResult] = useState<Result>({ kind: "idle" });
  const [open, setOpen] = useState(false);
  // 가장 최근에 누른 실행만 화면에 반영한다. 느린 실행이 뒤늦게 결과를 덮지 않게.
  const ticket = useRef(0);

  const isJavaScript = source.language === "javascript";
  const busy = result.kind === "running";
  const edited = code !== source.code;

  // 실행기를 누르기 전에 미리 데운다. 입력창에 포커스가 가거나 실행 버튼에 손이
  // 가는 순간이 "곧 누른다"는 신호다. 레슨을 여는 것만으로는 아무것도 받지 않는다.
  const warm = useCallback(() => {
    (isJavaScript
      ? import("../engine/javascript/runInBrowser.ts")
      : import("../engine/python/runInBrowser.ts")
    )
      .then((engine) => engine.warmUp())
      .catch(() => {});
  }, [isJavaScript]);

  const run = useCallback(
    async (text: string) => {
      const mine = ++ticket.current;
      setResult({ kind: "running", note: "준비 중…" });
      try {
        // 실행기는 처음 누를 때만 내려받는다. 레슨을 여는 것만으로는 받지 않는다.
        const { traceInBrowser } = isJavaScript
          ? await import("../engine/javascript/runInBrowser.ts")
          : await import("../engine/python/runInBrowser.ts");
        const doc: TraceDocument = await traceInBrowser(text, {
          lessonId: source.lessonId,
          path: source.path,
          modules: source.modules,
          files: source.files,
          onProgress: (note: string) => {
            if (mine === ticket.current) setResult({ kind: "running", note });
          },
        });
        if (mine !== ticket.current) return;
        const output: OutputEntry[] = [];
        let error: { name: string; message: string } | null = null;
        for (const event of doc.events) {
          if (event.type === "OUTPUT_APPEND") {
            output.push({ step: event.step, line: event.line ?? 0, stream: event.stream, text: event.text });
          } else if (event.type === "ERROR_THROW") {
            error = { name: event.name, message: event.message };
          }
        }
        // 오류가 잡혔다면(try/except) 실패가 아니다. 프로그램이 오류로 끝났는지는
        // 마지막 PROGRAM_END의 reason이 말한다. (끝 직전 이벤트가 ERROR_THROW다.)
        const end = doc.events.findLast((event) => event.type === "PROGRAM_END");
        const failed = end?.type === "PROGRAM_END" && end.reason === "error";
        setResult({
          kind: "done",
          output,
          events: doc.events.length,
          error: failed ? error : null,
          truncated: Boolean(doc.meta?.truncated),
        });
      } catch (e) {
        // Python 구문 오류는 Pyodide 내부 트레이스백이 통째로 온다. 마지막 줄이 오류 자체다.
        const lines = (e as Error).message.trim().split("\n");
        if (mine === ticket.current) setResult({ kind: "failed", message: lines[lines.length - 1]! });
      }
    },
    [isJavaScript, source],
  );

  // 다음에 numpy 같은 패키지를 쓰는 레슨이면 파일만 미리 받아 둔다(켜지는 않는다).
  useEffect(() => {
    if (isJavaScript) return;
    import("../engine/python/runInBrowser.ts")
      .then((engine) => {
        const names = engine.PREFETCH_ON[source.lessonId];
        if (names) engine.prefetchPackages(names);
      })
      .catch(() => {});
  }, [isJavaScript, source.lessonId]);

  // 본문의 코드 블록에서 온 요청: 코드를 싣고 바로 실행한다.
  useEffect(() => {
    const onLoad = (event: Event) => {
      const detail = (event as CustomEvent<{ code: string }>).detail;
      setCode(detail.code);
      setOpen(true);
      void run(detail.code);
    };
    window.addEventListener(PRACTICE_LOAD, onLoad);
    window.addEventListener(PRACTICE_WARM, warm);
    document.documentElement.dataset.practice = "ready";
    return () => {
      window.removeEventListener(PRACTICE_LOAD, onLoad);
      window.removeEventListener(PRACTICE_WARM, warm);
      delete document.documentElement.dataset.practice;
    };
  }, [run, warm]);

  const pick = (index: number) => {
    setActive(index);
    setCode(sources[index]!.code);
    setResult({ kind: "idle" });
  };

  const call = isJavaScript ? "console.log()" : "print()";

  return (
    <aside
      className="practice"
      data-open={open ? "true" : "false"}
      aria-label="코드 실행창"
      onPointerEnter={warm}
      onFocus={warm}
    >
      <button
        type="button"
        className="practice-toggle"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? "실행창 닫기 ✕" : "▶ 코드 실행창"}
      </button>

      <div className="practice-body">
        <header className="practice-head">
          <h2>코드 실행창</h2>
          <span className="practice-sub">{isJavaScript ? "JavaScript" : "Python"} · 읽다가 바로 실행</span>
        </header>

        {sources.length > 1 && (
          <div className="practice-tabs" role="tablist" aria-label="예제 선택">
            {sources.map((s, index) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={index === active}
                className={index === active ? "is-on" : ""}
                onClick={() => pick(index)}
              >
                {s.label}
              </button>
            ))}
          </div>
        )}

        <CodeEditor
          code={code}
          onChange={setCode}
          language={source.language}
          onRun={(text) => void run(text)}
          minRows={12}
          label="실행할 코드"
        />

        <div className="practice-actions">
          <button type="button" className="practice-run" disabled={busy} onClick={() => void run(code)}>
            {busy ? "실행 중…" : "▶ 실행"}
          </button>
          <button
            type="button"
            disabled={!edited || busy}
            onClick={() => {
              setCode(source.code);
              setResult({ kind: "idle" });
            }}
          >
            원래대로
          </button>
          <span className="practice-hint">Ctrl/⌘+Enter</span>
        </div>

        <section className="practice-out" role="status" aria-live="polite" aria-label="실행 결과">
          {result.kind === "idle" && (
            <p className="empty">
              코드를 고치거나 그대로 실행해 보세요. 본문의 코드 블록 위 <b>▶ 실행창에서 실행</b>
              을 누르면 그 코드가 여기로 옵니다.
            </p>
          )}
          {result.kind === "running" && <p className="empty">{result.note}</p>}
          {result.kind === "failed" && <p className="is-bad">실행 실패: {result.message}</p>}
          {result.kind === "done" && (
            <>
              {result.output.length === 0 && !result.error && (
                <p className="empty">
                  출력이 없습니다. <code>{call}</code>를 쓰면 여기에 나타납니다.
                </p>
              )}
              {result.output.length > 0 && (
                <ol className="output-list">
                  {result.output.map((entry, index) => (
                    <li key={index} className={`out out-${entry.stream}`}>
                      <span className="out-line">{entry.line}</span>
                      <code>{entry.text}</code>
                    </li>
                  ))}
                </ol>
              )}
              {result.error && (
                <p className="is-bad">
                  {result.error.name}: {result.error.message}
                </p>
              )}
              <p className="practice-meta">
                {result.error ? "오류로 끝남" : "정상 종료"} · {result.events.toLocaleString()}개 이벤트
                {result.truncated && " · 너무 길어 일부만 기록됨"}
              </p>
            </>
          )}
        </section>
      </div>
    </aside>
  );
}
