// 图文卡片：从网页版 roast/index.html 的 makeCard 搬过来，四种风格（简约、插画、拍立得、夜色）。
// 截图完整显示不裁切，正文前加上潜台词。
import { t } from "./i18n.js";
import { loadImage, exportJpg } from "./canvas.js";

export const CARD_STYLES = [
  { id: "minimal", key: "styleMinimal" },
  { id: "illustration", key: "styleIllustration" },
  { id: "polaroid", key: "stylePolaroid" },
  { id: "night", key: "styleNight" },
];

// iPhone 上自带苹方、宋体（Songti SC）和冬青黑体；楷体不是每台都有，没有时会退回宋体
const FONTS = {
  zh: { SANS: '"PingFang SC", "Helvetica Neue", "Hiragino Sans GB", "Noto Sans CJK SC", sans-serif',
        HAND: '"Kaiti SC", "STKaiti", "KaiTi", "Songti SC", "Noto Serif CJK SC", serif',
        SERIF: '"Songti SC", "STSong", "Noto Serif CJK SC", serif' },
  en: { SANS: '"Helvetica Neue", Arial, "PingFang SC", sans-serif',
        HAND: 'Georgia, "Times New Roman", "Songti SC", serif',
        SERIF: 'Georgia, "Times New Roman", "Songti SC", serif' },
  ja: { SANS: '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans CJK JP", "PingFang SC", sans-serif',
        HAND: '"Hiragino Mincho ProN", "Yu Mincho", "Noto Serif CJK JP", "Songti SC", serif',
        SERIF: '"Hiragino Mincho ProN", "Yu Mincho", "Noto Serif CJK JP", "Songti SC", serif' },
};

// iPhone 微信里 canvas 太高容易画不出来，超过这个高度就整体缩小
const MAX_H = 4096;

function cardText(r) { return (r.subtext ? "“" + r.subtext + "”\n" : "") + r.text; }
function wrapLines(ctx, text, maxWidth) {
  const lines = [];
  text.split("\n").forEach(par => {
    let line = "";
    for (const ch of (par.match(/[A-Za-z0-9À-ÿ'’\-]+\s*|\s+|[^]/gu) || [])) {
      const test = line + ch;
      if (ctx.measureText(test).width > maxWidth && line) {
        if (/^[，。！？、；：”’）》」』,.!?;:)]/.test(ch)) { lines.push(test); line = ""; continue; }
        lines.push(line.trimEnd()); line = ch.trimStart();
      } else line = test;
    }
    lines.push(line);
  });
  return lines;
}
function textBlock(ctx, text, font, width) { ctx.font = font; return wrapLines(ctx, text, width); }
function drawCover(ctx, img, x, y, w, h, bg = "#f3eee6") {
  const k = Math.min(w / img.width, h / img.height), dw = img.width * k, dh = img.height * k;
  ctx.fillStyle = bg; ctx.fillRect(x, y, w, h);
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}
const photoHeight = (img, w) => Math.min(Math.round(w * img.height / img.width), Math.round(w * 2.2));
function rng(seed) { let s = seed % 2147483647 || 7; return () => (s = s * 16807 % 2147483647) / 2147483647; }
function dateStr() { const d = new Date(); return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`; }
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function wobblyRect(ctx, x, y, w, h, rand, amp = 4) {
  const pts = [], step = 40;
  const edge = (x1, y1, x2, y2) => { const n = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1) / step));
    for (let i = 0; i < n; i++) pts.push([x1 + (x2 - x1) * i / n + (rand() - .5) * amp, y1 + (y2 - y1) * i / n + (rand() - .5) * amp]); };
  edge(x, y, x + w, y); edge(x + w, y, x + w, y + h); edge(x + w, y + h, x, y + h); edge(x, y + h, x, y);
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i <= pts.length; i++) { const p = pts[i % pts.length], q = pts[(i - 1) % pts.length]; ctx.quadraticCurveTo(q[0], q[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }
  ctx.closePath();
}
function doodleStar(ctx, x, y, r) { ctx.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.stroke(); }
function doodleHeart(ctx, x, y, s) {
  ctx.beginPath(); ctx.moveTo(x, y + s * .35);
  ctx.bezierCurveTo(x - s, y - s * .35, x - s * .45, y - s, x, y - s * .45);
  ctx.bezierCurveTo(x + s * .45, y - s, x + s, y - s * .35, x, y + s * .35); ctx.fill();
}
function doodleSun(ctx, x, y, r) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  for (let i = 0; i < 9; i++) { const a = i * Math.PI * 2 / 9; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r * 1.35, y + Math.sin(a) * r * 1.35); ctx.lineTo(x + Math.cos(a) * r * 1.8, y + Math.sin(a) * r * 1.8); ctx.stroke(); }
}
function doodleSprig(ctx, x, y, len, rand) {
  ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + len * .4, y - len * .25, x + len, y - len * .1); ctx.stroke();
  for (let i = 1; i < 5; i++) { const k = i / 5, px = x + len * k, py = y - len * .2 * Math.sin(k * Math.PI) - len * .05 * k;
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.ellipse(px, py + side * 14, 16, 7, side * -0.6 + (rand() - .5) * .3, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); } }
}
function wavyLine(ctx, x, y, w) { ctx.beginPath(); ctx.moveTo(x, y); for (let i = 0; i <= w; i += 6) ctx.lineTo(x + i, y + Math.sin(i / 14) * 5); ctx.stroke(); }

/**
 * 画卡片，返回临时文件路径。
 * opts: { canvas, photoPath, reading, mood, style, lang }
 */
export async function makeCard({ canvas, photoPath, reading: r, mood = "", style = "minimal", lang = "zh" }) {
  const { SANS, HAND, SERIF } = FONTS[lang] || FONTS.zh;
  const img = await loadImage(canvas, photoPath);
  let kitten = null;
  if (style === "illustration") { try { kitten = await loadImage(canvas, "/static/kitten.jpg"); } catch (e) {} }
  const W = 1080;
  const m = canvas.getContext("2d"); // 先用来量字宽
  // 定下整张卡片的高度，太高就整体缩小
  const setup = H => {
    const s = Math.min(1, MAX_H / H);
    canvas.width = Math.round(W * s); canvas.height = Math.round(H * s);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.scale(s, s);
    ctx.textAlign = "left"; ctx.globalCompositeOperation = "source-over";
    return ctx;
  };
  let ctx;

  if (style === "illustration") {
    const pad = 96, pw = W - pad * 2, ph = photoHeight(img, pw);
    const font = `46px ${HAND}`, lines = textBlock(m, cardText(r), font, pw - 20), lh = 80;
    const H = 150 + ph + 150 + lines.length * lh + 300;
    ctx = setup(H);
    const rand = rng(cardText(r).length * 131 + ph);
    ctx.fillStyle = "#fbf1df"; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 2600; i++) { ctx.fillStyle = `rgba(120,90,60,${rand() * .07})`; ctx.fillRect(rand() * W, rand() * H, 2, 2); }
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    const px = pad, py = 150;
    ctx.save(); ctx.translate(W / 2, py + ph / 2); ctx.rotate(-0.018); ctx.translate(-W / 2, -(py + ph / 2));
    ctx.fillStyle = "#fffaf0"; wobblyRect(ctx, px - 22, py - 22, pw + 44, ph + 44, rand, 6); ctx.fill();
    ctx.save(); wobblyRect(ctx, px, py, pw, ph, rand, 5); ctx.clip(); drawCover(ctx, img, px, py, pw, ph);
    ctx.fillStyle = "rgba(255,236,200,.12)"; ctx.fillRect(px, py, pw, ph); ctx.restore();
    ctx.strokeStyle = "#3b2f2a"; ctx.lineWidth = 5; wobblyRect(ctx, px - 22, py - 22, pw + 44, ph + 44, rand, 6); ctx.stroke();
    ctx.lineWidth = 2.5; wobblyRect(ctx, px - 14, py - 14, pw + 28, ph + 28, rand, 8); ctx.stroke();
    ctx.restore();
    const tape = (x, y, a) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = "rgba(240,170,130,.55)"; ctx.fillRect(-80, -22, 160, 44);
      ctx.strokeStyle = "rgba(200,120,90,.5)"; ctx.lineWidth = 2; ctx.setLineDash([6, 6]); ctx.strokeRect(-80, -22, 160, 44); ctx.setLineDash([]); ctx.restore(); };
    tape(px + 30, py - 18, -0.6); tape(px + pw - 30, py - 18, 0.55);
    ctx.strokeStyle = "#3b2f2a"; ctx.lineWidth = 4; ctx.fillStyle = "#f6c75e";
    doodleSun(ctx, W - 92, 92, 30);
    ctx.lineWidth = 3.5; ctx.strokeStyle = "#c0714f";
    doodleStar(ctx, 70, 110, 18); doodleStar(ctx, 140, 70, 11); doodleStar(ctx, W - 70, py + ph + 70, 14);
    let y = py + ph + 110;
    ctx.font = `34px ${HAND}`; const tag = r.tag + (mood ? " · " + mood : ""), tw = ctx.measureText(tag).width;
    ctx.fillStyle = "#f3d9c6"; ctx.beginPath(); ctx.ellipse(pad + tw / 2 + 10, y, tw / 2 + 40, 36, -0.03, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#3b2f2a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(pad + tw / 2 + 12, y + 2, tw / 2 + 44, 38, 0.02, 0.1, Math.PI * 2.05); ctx.stroke();
    ctx.fillStyle = "#8a4b30"; ctx.textBaseline = "middle"; ctx.fillText(tag, pad + 10, y + 2);
    y += 80;
    ctx.fillStyle = "#3b2f2a"; ctx.font = font; ctx.textBaseline = "top";
    lines.forEach(l => { ctx.fillText(l, pad + 10, y); y += lh; });
    y += 30;
    ctx.strokeStyle = "#5c7a4f"; ctx.fillStyle = "#a9c49a"; ctx.lineWidth = 3; doodleSprig(ctx, pad, y + 40, 220, rand);
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    if (kitten) ctx.drawImage(kitten, W - pad - 248, y - 14, 248, 108);
    else { ctx.fillStyle = "#e07a6a"; doodleHeart(ctx, W - pad - 30, y + 30, 30); }
    ctx.restore();
    ctx.strokeStyle = "#c9b59c"; ctx.lineWidth = 3; wavyLine(ctx, pad, y + 100, W - pad * 2);
    ctx.fillStyle = "#8a7a6a"; ctx.font = `28px ${HAND}`; ctx.textBaseline = "top";
    ctx.fillText(dateStr(), pad, y + 122); ctx.textAlign = "right"; ctx.fillText(t("tagline"), W - pad, y + 122);
  } else if (style === "polaroid") {
    const inner = 60, pw = W - inner * 2, ph = photoHeight(img, pw);
    const font = `44px ${HAND}`, lines = textBlock(m, cardText(r), font, pw), lh = 74;
    const H = inner + ph + 60 + lines.length * lh + 110;
    ctx = setup(H);
    ctx.fillStyle = "#fdfcf9"; ctx.fillRect(0, 0, W, H);
    drawCover(ctx, img, inner, inner, pw, ph);
    let y = inner + ph + 60;
    ctx.fillStyle = "#2f2b28"; ctx.font = font; ctx.textBaseline = "top";
    lines.forEach(l => { ctx.fillText(l, inner, y); y += lh; });
    ctx.fillStyle = "#9a918a"; ctx.font = `28px ${HAND}`;
    ctx.fillText((mood ? mood + "  " : "") + dateStr(), inner, y + 24);
    ctx.textAlign = "right"; ctx.fillText(t("tagline"), W - inner, y + 24);
  } else if (style === "night") {
    const pad = 80, ph = photoHeight(img, W);
    const font = `42px ${SANS}`, lines = textBlock(m, cardText(r), font, W - pad * 2), lh = 76;
    const top = 60, py = top + ph;
    const H = py + 170 + lines.length * lh + 200;
    ctx = setup(H);
    ctx.fillStyle = "#14151b"; ctx.fillRect(0, 0, W, H);
    drawCover(ctx, img, 0, top, W, ph, "#14151b");
    ctx.fillStyle = "#f3e6d4"; ctx.font = `600 64px ${SERIF}`; ctx.textBaseline = "alphabetic";
    ctx.fillText(mood || r.tag, pad, py + 100);
    ctx.fillStyle = "#c9a27e"; ctx.font = `30px ${SANS}`; ctx.fillText(r.tag, pad, py + 150);
    let y = py + 200;
    ctx.fillStyle = "#e6e0d8"; ctx.font = font; ctx.textBaseline = "top";
    lines.forEach(l => { ctx.fillText(l, pad, y); y += lh; });
    ctx.fillStyle = "#3a3b44"; ctx.fillRect(pad, y + 40, W - pad * 2, 2);
    ctx.fillStyle = "#8a8580"; ctx.font = `28px ${SANS}`;
    ctx.fillText(dateStr(), pad, y + 66); ctx.textAlign = "right"; ctx.fillText(t("tagline"), W - pad, y + 66);
  } else {
    // 简约（默认）
    const pad = 72, photoW = W - pad * 2, photoH = photoHeight(img, photoW);
    const lines = textBlock(m, cardText(r), `44px ${SERIF}`, photoW), lineH = 76;
    const H = pad + photoH + 64 + 50 + 30 + lines.length * lineH + 60 + 60 + pad;
    ctx = setup(H);
    ctx.fillStyle = "#fffdf9"; ctx.fillRect(0, 0, W, H);
    ctx.save(); roundRect(ctx, pad, pad, photoW, photoH, 28); ctx.clip(); drawCover(ctx, img, pad, pad, photoW, photoH); ctx.restore();
    let y = pad + photoH + 64;
    ctx.font = `30px ${SANS}`;
    const tag = r.tag + (mood ? "  ·  " + mood : ""), tw = ctx.measureText(tag).width + 40;
    ctx.fillStyle = "#fceade"; roundRect(ctx, pad, y - 6, tw, 50, 25); ctx.fill();
    ctx.fillStyle = "#b54418"; ctx.textBaseline = "middle"; ctx.fillText(tag, pad + 20, y + 19);
    y += 80;
    ctx.fillStyle = "#2b2622"; ctx.font = `44px ${SERIF}`; ctx.textBaseline = "top";
    lines.forEach(l => { ctx.fillText(l, pad, y + 14); y += lineH; });
    y += 60;
    ctx.fillStyle = "#e7dfd4"; ctx.fillRect(pad, y, photoW, 2);
    ctx.fillStyle = "#8a8077"; ctx.font = `28px ${SANS}`;
    ctx.fillText(dateStr(), pad, y + 24);
    ctx.textAlign = "right"; ctx.font = "italic bold 42px Georgia, serif"; ctx.fillStyle = "#302b26"; ctx.fillText("Moment", W - pad - 13, y + 13);
    ctx.fillStyle = "#e85d26"; ctx.beginPath(); ctx.arc(W - pad - 6, y + 45, 5, 0, Math.PI * 2); ctx.fill();
    const mw = ctx.measureText("Moment").width; ctx.font = `600 30px ${SANS}`; ctx.fillText(t("brandTag"), W - pad - 13 - mw - 16, y + 19);
  }
  return exportJpg(canvas, 0.92);
}
