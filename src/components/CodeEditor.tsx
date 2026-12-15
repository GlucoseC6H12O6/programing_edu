import { useId, useRef, useState, type KeyboardEvent } from "react";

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
  const textarea = useRef<HTMLTextAreaElement>(null);
  const suggestionId = useId();
  const [completion, setCompletion] = useState<{
    from: number;
    to: number;
    items: string[];
    selected: number;
  } | null>(null);

  const suggest = (value: string, caret: number, explicit = false) => {
    const prefix = value.slice(0, caret).match(/[A-Za-z_$][\w$]*$/)?.[0] ?? "";
    if (!prefix && !explicit) {
      setCompletion(null);
      return;
    }
    const builtins = language === "python"
      ? "and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return True try while with yield print len range str int float list dict set input enumerate zip sum min max sorted"
      : "async await break case catch class const continue default delete do else export extends false finally for from function if import in instanceof let new null return static super switch this throw true try typeof undefined var void while yield console Math Array Object String Number Boolean JSON Promise";
    const identifiers = value.match(/[A-Za-z_$][\w$]*/g) ?? [];
    const words = new Set([...builtins.split(" "), ...identifiers]);
    const items = [...words]
      .filter((word) => word.startsWith(prefix) && word !== prefix)
      .sort()
      .slice(0, 8);
    const suffix = value.slice(caret).match(/^[\w$]*/)?.[0] ?? "";
    setCompletion(items.length ? { from: caret - prefix.length, to: caret + suffix.length, items, selected: 0 } : null);
  };

  const acceptCompletion = (el: HTMLTextAreaElement, item: string) => {
    if (!completion) return;
    const next = el.value.slice(0, completion.from) + item + el.value.slice(completion.to);
    const caret = completion.from + item.length;
    onChange(next);
    setCompletion(null);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(caret, caret);
    });
  };

  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget;
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && onRun) {
      e.preventDefault();
      setCompletion(null);
      onRun(el.value);
      return;
    }
    if (e.key === " " && e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      if (el.selectionStart === el.selectionEnd) suggest(el.value, el.selectionStart, true);
      return;
    }
    if (completion) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const delta = e.key === "ArrowDown" ? 1 : -1;
        setCompletion({ ...completion, selected: (completion.selected + delta + completion.items.length) % completion.items.length });
        return;
      }
      if ((e.key === "Enter" || e.key === "Tab") && !e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        acceptCompletion(el, completion.items[completion.selected]!);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        setCompletion(null);
        return;
      }
      if (["ArrowLeft", "ArrowRight", "Home", "End", "PageUp", "PageDown"].includes(e.key)) {
        setCompletion(null);
      }
    }
    if (e.key === "Tab") {
      // Python은 들여쓰기가 문법이다. Tab이 초점을 옮기면 고칠 수가 없다.
      // 대신 Esc로 빠져나갈 수 있어 초점이 갇히지 않는다.
      e.preventDefault();
      const { selectionStart: from, selectionEnd: to } = el;
      setCompletion(null);
      onChange(`${el.value.slice(0, from)}    ${el.value.slice(to)}`);
      requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = from + 4;
      });
    } else if (e.key === "Escape") {
      e.preventDefault();
      el.blur();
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
          ref={textarea}
          value={code}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          placeholder={placeholder}
          onChange={(e) => {
            const el = e.currentTarget;
            onChange(el.value);
            if (el.selectionStart === el.selectionEnd) suggest(el.value, el.selectionStart);
            else setCompletion(null);
          }}
          onClick={() => setCompletion(null)}
          onKeyDown={onKey}
          aria-autocomplete="list"
          aria-controls={completion ? suggestionId : undefined}
          aria-activedescendant={completion ? `${suggestionId}-${completion.selected}` : undefined}
          onScroll={(e) => {
            const pre = paint.current;
            if (!pre) return;
            pre.scrollTop = e.currentTarget.scrollTop;
            pre.scrollLeft = e.currentTarget.scrollLeft;
          }}
          rows={Math.min(26, Math.max(minRows, code.split("\n").length + 1))}
        />
      </div>
      {completion && (
        <ul className="practice-completions" id={suggestionId} role="listbox" aria-label="자동완성 제안">
          {completion.items.map((item, index) => (
            <li
              id={`${suggestionId}-${index}`}
              key={item}
              role="option"
              aria-selected={index === completion.selected}
              onMouseDown={(e) => {
                e.preventDefault();
                if (textarea.current) acceptCompletion(textarea.current, item);
              }}
            >{item}</li>
          ))}
        </ul>
      )}
      <span className="sr-only" role="status" aria-live="polite">
        {completion ? `자동완성 ${completion.items.length}개. 위아래 화살표로 선택하고 Enter 또는 Tab으로 적용합니다.` : ""}
      </span>
    </label>
  );
}
