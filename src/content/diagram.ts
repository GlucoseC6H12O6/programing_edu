/**
 * 원고의 선 문자 그림(┌─┐ │ → ▼ …)을 SVG 도형으로 다시 그린다.
 *
 * 원고는 글자로 그렸다. 글자로 그린 선은 글꼴·자간·줄 간격에 따라 끊기고
 * 어긋난다. 그래서 글자 격자(한글 = 두 칸)를 그대로 읽어
 *  - 선 문자는 진짜 선과 둥근 모서리로,
 *  - 화살표 문자는 진짜 화살촉으로,
 *  - 닫힌 상자는 바탕색이 있는 도형으로,
 *  - 나머지는 같은 자리에 놓인 글자로
 * 바꾼다. 원고는 한 글자도 고치지 않는다.
 */

type Conn = { l?: 1; r?: 1; u?: 1; d?: 1 };

const LINE: Record<string, Conn> = {
  "─": { l: 1, r: 1 }, "═": { l: 1, r: 1 },
  "│": { u: 1, d: 1 },
  "┌": { r: 1, d: 1 }, "┐": { l: 1, d: 1 },
  "└": { r: 1, u: 1 }, "┘": { l: 1, u: 1 },
  "┬": { l: 1, r: 1, d: 1 }, "┴": { l: 1, r: 1, u: 1 },
  "├": { u: 1, d: 1, r: 1 }, "┤": { u: 1, d: 1, l: 1 },
  "┼": { l: 1, r: 1, u: 1, d: 1 },
};
/** 화살표: 자기 칸에 짧은 줄기와 촉을 그린다. */
const ARROW: Record<string, { dir: "r" | "l" | "d" | "u"; shaft: boolean }> = {
  "→": { dir: "r", shaft: true }, "←": { dir: "l", shaft: true },
  "↓": { dir: "d", shaft: true }, "↑": { dir: "u", shaft: true },
  "▶": { dir: "r", shaft: false }, "◀": { dir: "l", shaft: false },
  "▼": { dir: "d", shaft: false }, "▲": { dir: "u", shaft: false },
};

const WIDE_RE = /[\u1100-\u115f\u2e80-\u303e\u3041-\u33ff\u3400-\u4dbf\u4e00-\u9fff\ua960-\ua97f\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe4f\uff00-\uff60\uffe0-\uffe6]/;
const HANGUL_RE = /[\u1100-\u11ff\u3130-\u318f\uac00-\ud7a3]/;

const CW = 8; // 한 칸의 폭
const CH = 24; // 한 줄의 높이
const PAD = 16;

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

type Cell = { ch: string; cont?: boolean };

function toGrid(body: string): Cell[][] {
  let lines = body.replace(/\s+$/, "").split("\n").map((l) => l.replace(/\s+$/, ""));
  while (lines.length && !lines[0]!.trim()) lines.shift();
  const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => l.length - l.trimStart().length));
  lines = lines.map((l) => l.slice(Number.isFinite(indent) ? indent : 0));
  return lines.map((line) => {
    const row: Cell[] = [];
    for (const ch of line) {
      row.push({ ch });
      if (WIDE_RE.test(ch)) row.push({ ch: "", cont: true });
    }
    return row;
  });
}

/** 선·화살표 문자가 하나라도 있어야 도형으로 바꿀 가치가 있다. */
export function hasShapes(body: string): boolean {
  return [...body].some((ch) => ch in LINE || ch in ARROW);
}

export function diagramSvg(body: string): string {
  const grid = toGrid(body);
  const rows = grid.length;
  const cols = Math.max(...grid.map((r) => r.length), 1);
  const at = (r: number, c: number): string => grid[r]?.[c]?.ch ?? "";

  /** 이 칸이 각 방향으로 선을 내미는가. */
  const conn = (r: number, c: number): Conn => {
    const ch = at(r, c);
    if (ch in LINE) return LINE[ch]!;
    const a = ARROW[ch];
    if (!a) return {};
    // 줄기 있는 화살표는 양쪽으로 이어지고, 촉만 있는 화살표는 뒤쪽만 이어진다.
    if (a.dir === "r") return a.shaft ? { l: 1, r: 1 } : { l: 1 };
    if (a.dir === "l") return a.shaft ? { l: 1, r: 1 } : { r: 1 };
    if (a.dir === "d") return a.shaft ? { u: 1, d: 1 } : { u: 1 };
    return a.shaft ? { u: 1, d: 1 } : { d: 1 };
  };

  const X = (c: number) => PAD + c * CW;
  const Y = (r: number) => PAD + r * CH;
  const R = CW / 2; // 둥근 모서리 반지름

  let boxes = "";
  let path = "";
  let heads = "";
  let texts = "";

  // ── 닫힌 상자: ┌ 에서 오른쪽 ┐, 아래쪽 └, 그리고 ┘ 가 모두 맞아야 한다.
  const rects: { r1: number; c1: number; r2: number; c2: number }[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < grid[r]!.length; c++) {
      if (at(r, c) !== "┌") continue;
      // 윗변에 `┌─ global ──┐`처럼 이름표 글자가 들어 있을 수 있다.
      let c2 = c + 1;
      while (c2 < cols && at(r, c2) !== "┐" && at(r, c2) !== "┌") c2++;
      if (at(r, c2) !== "┐") continue;
      let r2 = r + 1;
      while (r2 < rows && "│├┤┼".includes(at(r2, c) || " ")) r2++;
      if (at(r2, c) !== "└" || at(r2, c2) !== "┘") continue;
      rects.push({ r1: r, c1: c, r2, c2 });
    }
  rects.sort((a, b) => (b.r2 - b.r1) * (b.c2 - b.c1) - (a.r2 - a.r1) * (a.c2 - a.c1));
  for (const q of rects) {
    const x = X(q.c1) + R, y = Y(q.r1) + CH / 2;
    boxes += `<rect class="dg-box" x="${x}" y="${y}" width="${(q.c2 - q.c1) * CW}" height="${(q.r2 - q.r1) * CH}" rx="${R}"/>`;
  }

  // ── 선: 칸마다 중심에서 이어진 쪽의 가장자리까지. 모서리는 둥글게.
  const hSegs: Record<number, [number, number][]> = {};
  const vSegs: Record<number, [number, number][]> = {};
  const pushSeg = (m: Record<number, [number, number][]>, key: number, a: number, b: number) => {
    const list = (m[key] ??= []);
    const last = list[list.length - 1];
    if (last && last[1] === a) last[1] = b;
    else list.push([a, b]);
  };

  for (let r = 0; r < rows; r++)
    for (let c = 0; c < grid[r]!.length; c++) {
      const k = conn(r, c);
      if (!(k.l || k.r || k.u || k.d)) continue;
      const cx = X(c) + CW / 2, cy = Y(r) + CH / 2;
      const horiz = !!(k.l || k.r), vert = !!(k.u || k.d);
      const isArrow = at(r, c) in ARROW;

      if (!isArrow && horiz && vert && !(k.l && k.r) && !(k.u && k.d)) {
        // 모서리: ┌ ┐ └ ┘
        const sx = k.r ? X(c) + CW : X(c);
        const sy = k.d ? Y(r) + CH : Y(r);
        const dx = k.r ? 1 : -1, dy = k.d ? 1 : -1;
        path += `M${sx} ${cy}H${cx + dx * R}Q${cx} ${cy} ${cx} ${cy + dy * R}V${sy}`;
        continue;
      }
      if (horiz) pushSeg(hSegs, cy, k.l ? X(c) : cx, k.r ? X(c) + CW : cx);
      if (vert) pushSeg(vSegs, cx, k.u ? Y(r) : cy, k.d ? Y(r) + CH : cy);

      const a = ARROW[at(r, c)];
      if (a) {
        const s = 4.5; // 촉의 크기
        const [tx, ty] = (
          a.dir === "r" ? [X(c) + CW, cy] : a.dir === "l" ? [X(c), cy] : a.dir === "d" ? [cx, Y(r) + CH] : [cx, Y(r)]
        ) as [number, number];
        const pts =
          a.dir === "r" ? `${tx - s * 1.6},${ty - s} ${tx},${ty} ${tx - s * 1.6},${ty + s}`
          : a.dir === "l" ? `${tx + s * 1.6},${ty - s} ${tx},${ty} ${tx + s * 1.6},${ty + s}`
          : a.dir === "d" ? `${tx - s},${ty - s * 1.6} ${tx},${ty} ${tx + s},${ty - s * 1.6}`
          : `${tx - s},${ty + s * 1.6} ${tx},${ty} ${tx + s},${ty + s * 1.6}`;
        heads += `<polygon points="${pts}"/>`;
      }
    }
  for (const [y, list] of Object.entries(hSegs)) for (const [a, b] of list) path += `M${a} ${y}H${b}`;
  for (const [x, list] of Object.entries(vSegs)) for (const [a, b] of list) path += `M${x} ${a}V${b}`;

  // ── 글자: 두 칸 이상 띄어진 곳과 선 문자에서 끊어, 각 덩어리를 제자리에 놓는다.
  const flat: string[] = [];
  const isText = (cell?: Cell) =>
    !!cell && !cell.cont && cell.ch.trim() !== "" && !(cell.ch in LINE) && !(cell.ch in ARROW);
  for (let r = 0; r < rows; r++) {
    const row = grid[r]!;
    let c = 0;
    while (c < row.length) {
      if (!isText(row[c])) { c++; continue; }
      const start = c;
      let text = "";
      let end = c;
      while (c < row.length) {
        const cell = row[c]!;
        if (cell.cont) { c++; continue; }
        if (isText(cell)) { text += cell.ch; end = c + (WIDE_RE.test(cell.ch) ? 2 : 1); c++; continue; }
        // 한 칸짜리 공백은 단어 사이로 본다
        if (cell.ch === " " && isText(row[c + 1])) { text += " "; c++; continue; }
        break;
      }
      const width = (end - start) * CW;
      const mono = !HANGUL_RE.test(text) && !WIDE_RE.test(text);
      texts += `<text class="${mono ? "dg-m" : "dg-s"}" x="${X(start)}" y="${Y(r) + CH / 2 + 5}" textLength="${width}" lengthAdjust="spacingAndGlyphs">${esc(text)}</text>`;
      flat.push(text);
    }
  }

  const w = PAD * 2 + cols * CW;
  const h = PAD * 2 + rows * CH;
  return (
    `<svg class="dg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" role="img" aria-label="${esc(flat.join(" / "))}">` +
    boxes +
    `<path class="dg-line" d="${path}"/>` +
    `<g class="dg-head">${heads}</g>` +
    texts +
    `</svg>`
  );
}
