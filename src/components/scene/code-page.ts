/** Draws a source file with line numbers and syntax colors onto a canvas. */
const COLORS = {
  comment: "#7d8bab",
  string: "#ffcb8b",
  number: "#ff9d8a",
  keyword: "#c3a6ff",
  call: "#82b7ff",
  plain: "#e3e9f5",
};

const TOKENS =
  /(?<comment>\/\/.*|\/\*.*?\*\/)|(?<string>"[^"]*"|'[^']*'|`[^`]*`)|(?<number>\b\d[\d_.]*\b)|(?<keyword>\b(?:const|let|for|of|if|else|return|await|async|function|throw|new|export|import|type|typeof|try|catch|finally|void|null|true|false|while|continue)\b)|(?<call>\b\w+(?=\())/g;

export const FONT = '"Martian Mono Variable"';
const SIZE = 10.5;
const LINE = 14;
const COLUMN = 610;

export function drawCodePage(text: string, dpr: number): HTMLCanvasElement {
  const lines = text.trimEnd().replaceAll("\t", "  ").split("\n");
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(COLUMN * dpr);
  canvas.height = Math.round((lines.length + 2) * LINE * dpr);

  const ctx = canvas.getContext("2d")!;
  ctx.scale(dpr, dpr);
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, COLUMN, canvas.height);
  ctx.font = `700 ${SIZE}px ${FONT}, monospace`;
  if ("fontStretch" in ctx) ctx.fontStretch = "condensed";
  const advance = ctx.measureText("0").width;

  const put = (part: string, column: number, y: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillText(part, 40 + column * advance, y);
  };

  lines.forEach((line, i) => {
    const y = (i + 1) * LINE;
    ctx.fillStyle = COLORS.comment;
    ctx.fillText(String(i + 1).padStart(3), 6, y);

    let end = 0;
    for (const match of line.matchAll(TOKENS)) {
      put(line.slice(end, match.index), end, y, COLORS.plain);
      const kind = Object.entries(match.groups!).find(([, value]) => value !== undefined)![0];
      put(match[0], match.index, y, COLORS[kind as keyof typeof COLORS]);
      end = match.index + match[0].length;
    }
    put(line.slice(end), end, y, COLORS.plain);
  });
  return canvas;
}
