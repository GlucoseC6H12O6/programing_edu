import { useRef } from "react";

import { highlight } from "../engine/highlight.ts";

interface Props {
  code: string;
  onChange: (code: string) => void;
  language: "python" | "javascript";
  /** Ctrl/⌘+Enter */
  onRun?: (code: string) => void;
  minRows?: number;
  label?: string;
  placeholder?: string;
}

/**
 * 색이 입혀지는 코드 입력창.
 *
 * 색은 뒤의 <pre>가 그리고, 위의 textarea는 글자를 투명하게 두어 입력만 맡는다.
 * 실행창(PracticePane)과 연습문제·예측 상자가 같은 입력창을 쓴다.
 */
export function CodeEditor({ code, onChange, language, onRun, minRows = 6, label = "코드", placeholder }: Props) {
  const paint = useRef<HTMLPreElement>(null);

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget;
    if (e.key === "Tab") {
      // Python은 들여쓰기가 문법이다. Tab이 초점을 옮기면 고칠 수가 없다.
      // 대신 Esc로 빠져나갈 수 있어 초점이 갇히지 않는다.
      e.preventDefault();
      const { selectionStart: from, selectionEnd: to } = el;
      onChange(`${el.value.slice(0, from)}    ${el.value.slice(to)}`);
      requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = from + 4;
      });
    } else if (e.key === "Escape") {
      e.preventDefault();
      el.blur();
    } else if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && onRun) {
      e.preventDefault();
      onRun(el.value);
    }
  };

  return (
    <label className="practice-editor">
      <span className="sr-only">{label}</span>
      <div className="practice-box">
        <pre ref={paint} className="practice-paint" aria-hidden="true">
          <code>
            {code.split("\n").map((line, row) => (
              <span key={row}>
                {highlight(line, language).map((token, i) =>
                  token.cls ? (
                    <span key={i} className={token.cls}>
                      {token.text}
                    </span>
                  ) : (
                    token.text
                  ),
                )}
                {"\n"}
              </span>
            ))}
          </code>
        </pre>
        <textarea
          value={code}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKey}
          onScroll={(e) => {
            const pre = paint.current;
            if (!pre) return;
            pre.scrollTop = e.currentTarget.scrollTop;
            pre.scrollLeft = e.currentTarget.scrollLeft;
          }}
          rows={Math.min(26, Math.max(minRows, code.split("\n").length + 1))}
        />
      </div>
    </label>
  );
}
