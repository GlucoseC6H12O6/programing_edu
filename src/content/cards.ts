/**
 * 교재 §5의 `diagram` fence를 카드·상자·화살표 도식(HTML)으로 그린다.
 *
 * 원고는 글자로 그린 그림이 아니라 "무엇이 무엇을 가리키는가"를 JSON 트리로
 * 적는다. 같은 구성요소(이름표, 값 카드, 칸 줄, 기록 카드, 흐름, 중첩 상자)를
 * 조합하면 레슨마다 모양이 달라도 한 가지 그림 언어로 읽힌다.
 *
 * 노드는 문자열(값 글자) 또는 `{ t: 종류, ... }`다.
 *   name   이름표(변수 이름)            { t:"name", s }
 *   val    값 카드                       { t:"val", s, sub? }
 *   cells  칸이 이어진 줄(List·Array)    { t:"cells", title?, idx?, idx2?, cells, hl? }
 *   record 키/값 기록 카드(dict·object)  { t:"record", title?, rows:[[키, 값]] }
 *   table  표                            { t:"table", head, rows, rowHead? }
 *   box    제목이 붙은 중첩 상자         { t:"box", title?, kids }
 *   cols   나란히                        { t:"cols", kids }
 *   flow   화살표로 이은 흐름            { t:"flow", dir?, kids, vias? }
 *   map    왼쪽 → 오른쪽 한 줄들         { t:"map", rows:[{from,to,via?}] }
 *   alias  이름표 여럿이 한 값을 가리킴  { t:"alias", names, to }
 *   step   번호가 붙은 단계 카드         { t:"step", n?, s, sub? }
 *   code   코드 한 줄                    { t:"code", s }
 *   note   작은 설명 글                  { t:"note", s }
 * 공통: tone(ok·bad·warn·dim·hot·accent), cap(아래 설명), side({via,node} — flow 안에서 옆으로 뻗는 갈래)
 */

type Tone = "ok" | "bad" | "warn" | "dim" | "hot" | "accent";
interface Base {
  tone?: Tone;
  cap?: string;
  side?: { via?: string; node: Node; tone?: Tone };
}
type Node =
  | string
  | (Base & { t: "name"; s: string })
  | (Base & { t: "val"; s: string; sub?: string })
  | (Base & {
      t: "cells";
      title?: string;
      idx?: (string | number)[];
      idx2?: (string | number)[];
      cells: string[];
      hl?: number[];
    })
  | (Base & { t: "record"; title?: string; rows: [string, Node][] })
  | (Base & { t: "table"; head?: string[]; rows: string[][]; rowHead?: boolean; hl?: [number, number][] })
  | (Base & { t: "box"; title?: string; kids: Node[] })
  | (Base & { t: "cols"; kids: Node[] })
  | (Base & { t: "flow"; dir?: "down" | "right"; kids: Node[]; vias?: (string | null)[] })
  | (Base & { t: "map"; rows: { from: Node; to: Node; via?: string; tone?: Tone }[] })
  | (Base & { t: "alias"; names: string[]; to: Node })
  | (Base & { t: "step"; n?: string; s: string; sub?: string })
  | (Base & { t: "code"; s: string })
  | (Base & { t: "note"; s: string });

const esc = (s: string): string =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const tone = (n: { tone?: Tone }): string => (n.tone ? ` dc-${n.tone}` : "");

function cap(n: { cap?: string }): string {
  return n.cap ? `<div class="dc-cap">${esc(n.cap)}</div>` : "";
}

function edge(dir: "down" | "right", label?: string | null): string {
  const l = label ? `<span>${esc(label)}</span>` : "";
  return `<div class="dc-edge dc-edge-${dir}">${l}<i></i></div>`;
}

function render(n: Node): string {
  if (typeof n === "string") return `<span class="dc-txt">${esc(n)}</span>`;
  switch (n.t) {
    case "name":
      return `<span class="dc-name${tone(n)}">${esc(n.s)}</span>${cap(n)}`;
    case "val":
      return (
        `<div class="dc-val${tone(n)}"><span>${esc(n.s)}</span>` +
        (n.sub ? `<small>${esc(n.sub)}</small>` : "") +
        `</div>${cap(n)}`
      );
    case "cells": {
      const idx = n.idx
        ? `<div class="dc-idx">${n.idx.map((i) => `<span>${esc(String(i))}</span>`).join("")}</div>`
        : "";
      const idx2 = n.idx2
        ? `<div class="dc-idx dc-idx2">${n.idx2.map((i) => `<span>${esc(String(i))}</span>`).join("")}</div>`
        : "";
      const cells = n.cells
        .map((c, i) => `<span class="dc-cell${n.hl?.includes(i) ? " dc-hl" : ""}">${esc(c)}</span>`)
        .join("");
      // 인덱스 줄과 칸 줄의 열이 같은 폭으로 맞도록 한 격자 안에 둔다.
      const cols = `style="--n:${n.cells.length}"`;
      return (
        `<div class="dc-cellsbox${tone(n)}">` +
        (n.title ? `<div class="dc-title">${esc(n.title)}</div>` : "") +
        `<div class="dc-cellgrid" ${cols}>${idx}<div class="dc-strip">${cells}</div>${idx2}</div>` +
        `</div>${cap(n)}`
      );
    }
    case "record":
      return (
        `<div class="dc-record${tone(n)}">` +
        (n.title ? `<div class="dc-title">${esc(n.title)}</div>` : "") +
        n.rows
          .map(([k, v]) => `<div class="dc-kv"><span class="dc-k">${esc(k)}</span><span class="dc-v">${render(v)}</span></div>`)
          .join("") +
        `</div>${cap(n)}`
      );
    case "table": {
      const hl = new Set((n.hl ?? []).map(([r, c]) => `${r},${c}`));
      const head = n.head
        ? `<thead><tr>${n.head.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead>`
        : "";
      const body = n.rows
        .map(
          (r, ri) =>
            `<tr>${r
              .map((c, ci) => {
                const th = n.rowHead && ci === 0;
                const cls = hl.has(`${ri},${ci}`) ? ` class="dc-hl"` : "";
                return th ? `<th scope="row">${esc(c)}</th>` : `<td${cls}>${esc(c)}</td>`;
              })
              .join("")}</tr>`,
        )
        .join("");
      return `<table class="dc-table${tone(n)}">${head}<tbody>${body}</tbody></table>${cap(n)}`;
    }
    case "box":
      return (
        `<div class="dc-box${tone(n)}">` +
        (n.title ? `<div class="dc-title">${esc(n.title)}</div>` : "") +
        `<div class="dc-stack">${n.kids.map(render).join("")}</div></div>${cap(n)}`
      );
    case "cols":
      return `<div class="dc-cols${tone(n)}">${n.kids.map((k) => `<div class="dc-col">${render(k)}</div>`).join("")}</div>${cap(n)}`;
    case "flow": {
      const dir = n.dir ?? "down";
      const parts: string[] = [];
      n.kids.forEach((k, i) => {
        if (i > 0) parts.push(edge(dir, n.vias?.[i - 1]));
        const side = typeof k !== "string" ? k.side : undefined;
        const body = render(k);
        parts.push(
          side
            ? `<div class="dc-sidegroup"><div class="dc-main">${body}</div>` +
                `<div class="dc-edge dc-edge-right">${side.via ? `<span>${esc(side.via)}</span>` : ""}<i></i></div>` +
                `<div class="dc-sidenode">${render(side.node)}</div></div>`
            : `<div class="dc-item">${body}</div>`,
        );
      });
      return `<div class="dc-flow dc-flow-${dir}${tone(n)}">${parts.join("")}</div>${cap(n)}`;
    }
    case "map":
      return (
        `<div class="dc-map">` +
        n.rows
          .map(
            (r) =>
              `<div class="dc-maprow${tone(r)}"><div class="dc-from">${render(r.from)}</div>` +
              edge("right", r.via) +
              `<div class="dc-to">${render(r.to)}</div></div>`,
          )
          .join("") +
        `</div>${cap(n)}`
      );
    case "alias":
      return (
        `<div class="dc-alias">` +
        `<div class="dc-names">${n.names.map((s) => `<span class="dc-name">${esc(s)}</span>`).join("")}</div>` +
        `<div class="dc-bracket" aria-hidden="true"></div>` +
        edge("right") +
        `<div class="dc-to">${render(n.to)}</div></div>${cap(n)}`
      );
    case "step":
      return (
        `<div class="dc-step${tone(n)}">` +
        (n.n ? `<b class="dc-num">${esc(n.n)}</b>` : "") +
        `<div class="dc-steptxt"><span>${esc(n.s)}</span>${n.sub ? `<small>${esc(n.sub)}</small>` : ""}</div></div>${cap(n)}`
      );
    case "code":
      return `<code class="dc-code${tone(n)}">${esc(n.s)}</code>${cap(n)}`;
    case "note":
      return `<p class="dc-note${tone(n)}">${esc(n.s)}</p>`;
  }
}

/** `diagram` fence 본문(JSON) → 그림 HTML. 틀리면 빌드가 멈추도록 던진다. */
export function cardsHtml(body: string): string {
  let spec: Node | Node[];
  try {
    spec = JSON.parse(body) as Node | Node[];
  } catch (e) {
    throw new Error(`diagram fence가 올바른 JSON이 아니다: ${(e as Error).message}\n${body.slice(0, 120)}`);
  }
  const nodes = Array.isArray(spec) ? spec : [spec];
  return `<div class="dc">${nodes.map((n) => `<div class="dc-block">${render(n)}</div>`).join("")}</div>`;
}

/** 접근성용 한 줄 요약: 그림 안의 글자를 순서대로 모은다. */
export function cardsLabel(body: string): string {
  const out: string[] = [];
  const walk = (v: unknown): void => {
    if (typeof v === "string") out.push(v);
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object")
      for (const [k, x] of Object.entries(v)) if (k !== "t" && k !== "tone" && k !== "dir") walk(x);
  };
  walk(JSON.parse(body));
  return out.join(" ").replace(/"/g, "'").slice(0, 300);
}

/**
 * §5 밖의 `text` 블록 가운데 "이름 ─→ 값" 줄로만 이뤄진 것(실행 단계마다 붙는
 * 상태 스냅샷)을 이름표 → 값 카드로 그린다. 한 줄이라도 그 모양이 아니면
 * null — 호출한 쪽이 원래 글자 블록으로 둔다.
 */
const BIND_LINE = /^(?<name>(?:(?:module|class):)?[\w가-힣.,#\s]{1,26}?)\s+[─═]+[→▶]\s+(?<rest>\S.*)$/;

export function bindHtml(body: string): string | null {
  const lines = body.split("\n").filter((l) => l.trim() !== "");
  if (lines.length === 0 || lines.length > 6) return null;
  const rows: { from: Node; to: Node }[] = [];
  for (const raw of lines) {
    const m = BIND_LINE.exec(raw.trim());
    if (!m?.groups) return null;
    let value = m.groups.rest!.trim();
    let note: string | undefined;
    const paren = /\s{2,}\((.+)\)\s*$/.exec(value) ?? /\s+←\s+(.+)$/.exec(value);
    if (paren) {
      note = paren[1];
      value = value.slice(0, paren.index).trim();
    }
    const names = m.groups.name!.trim();
    rows.push({
      from: { t: "name", s: names },
      to: note ? { t: "val", s: value, sub: note } : { t: "val", s: value },
    });
  }
  return `<div class="dc">${render({ t: "map", rows })}</div>`;
}
