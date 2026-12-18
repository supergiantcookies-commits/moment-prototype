import { CONFIG } from "./config.js";
import { t, lang } from "./i18n.js";
import { SYSTEM_PROMPT, AI_LANG_RULE, LANG_HEAD, BANNED_ZH, LANG_NAME } from "./prompt.js";
import { loadLikes } from "./store.js";

function post(body) {
  return new Promise((resolve, reject) => {
    uni.request({
      url: CONFIG.endpoint,
      method: "POST",
      header: { "Content-Type": "application/json" },
      data: body,
      timeout: CONFIG.timeout,
      dataType: "text",
      success: res => resolve(res),
      fail: err => reject(new Error(t("errNetwork") + (err && err.errMsg ? "\n（" + err.errMsg + "）" : ""))),
    });
  });
}

function parseJson(s) { try { return typeof s === "string" ? JSON.parse(s) : (s || {}); } catch (e) { return {}; } }

function likedHint() {
  const likes = loadLikes();
  if (likes.length < 3) return "";
  const sample = likes.slice(0, 2).map(x => "“" + x.text.slice(0, 60) + "”").join("；");
  return `（我之前觉得说得特别准的解读比如：${sample}。可以参考这种犀利程度，但不要照抄。）`;
}

// 把中转和阿里云平台的各种报错翻译成人话（和网页版一致）
function errorFrom(res) {
  const detail = typeof res.data === "string" ? res.data : JSON.stringify(res.data || "");
  const raw = parseJson(detail), err = raw.error || {};
  if (raw.Code === "AccessDenied" && /debt/i.test(raw.Message || "")) return new Error(t("errDebt"));
  const att = Array.isArray(err.attempts) ? err.attempts.map(a => a.model + " " + a.status + (a.code ? "/" + a.code : "")).join("，") : "";
  const diag = att ? "\n（" + t("detail") + "：" + att + "）" : "";
  if (err.type === "content_filtered") return new Error(t("errFiltered"));
  if (err.type === "rate_limited") return new Error(t("errRate") + diag);
  if (err.type === "quota") return new Error(t("errQuota") + diag);
  if (res.statusCode === 429 || err.type === "busy") return new Error(t("errBusy") + diag);
  if (res.statusCode === 504) return new Error(t("errSlow"));
  if (res.statusCode === 403 && /forbidden origin/.test(detail)) return new Error(t("errGeneric", { d: "403 中转还没放行小程序，需要重新部署中转代码" }));
  return new Error(t("errGeneric", { d: `${res.statusCode}${raw.Code ? ": " + raw.Code + " " + (raw.Message || "") : ""}${att ? ": " + att : ""}` }));
}

function contentOf(res) {
  const data = parseJson(res.data);
  const c = data?.choices?.[0]?.message?.content || "";
  return typeof c === "string" ? c : JSON.stringify(c);
}

export async function callAI(imageDataUrl, extraInstruction) {
  const L = lang.current;
  const body = {
    model: CONFIG.model,
    temperature: 1.0,
    messages: [
      { role: "system", content: (LANG_HEAD[L] || "") + SYSTEM_PROMPT + (AI_LANG_RULE[L] || "") },
      { role: "user", content: [
        { type: "image_url", image_url: { url: imageDataUrl } },
        { type: "text", text: "这是一张朋友圈截图，帮我毒舌解读一下。" + likedHint() + (extraInstruction || "") + (LANG_HEAD[L] || "") },
      ] },
    ],
  };
  const res = await post(body);
  if (res.statusCode < 200 || res.statusCode >= 300) throw errorFrom(res);
  return parseResult(contentOf(res));
}

export function parseResult(text) {
  const L = lang.current;
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) throw new Error(t("errFormat"));
  let obj; try { obj = JSON.parse(m[0]); } catch (e) { throw new Error(t("errFormat")); }
  if (!obj.text) throw new Error(t("errEmpty"));
  const v = Math.max(1, Math.min(5, Math.round(Number(obj.score?.value) || 3)));
  const label = String(obj.score?.label || t("defLabel")).slice(0, L === "en" ? 28 : 10);
  return {
    stars: v,
    label,
    mood: `${label} ${v}/5`,
    // 打码框：模型给的是 0 到 1000 的相对坐标，四周放大一点，宁大勿小
    mask: (Array.isArray(obj.mask) ? obj.mask : []).map(b => (Array.isArray(b) ? b : [b?.x1, b?.y1, b?.x2, b?.y2]).map(Number))
      .filter(b => b.length === 4 && b.every(n => isFinite(n)))
      .map(([a, b, c, d]) => [Math.min(a, c) - 18, Math.min(b, d) - 12, Math.max(a, c) + 18, Math.max(b, d) + 12].map(n => Math.max(0, Math.min(1000, n))))
      .filter(([a, b, c, d]) => c - a >= 5 && d - b >= 5).slice(0, 40),
    reading: {
      tag: String(obj.tag || t("defTag")).slice(0, L === "en" ? 32 : 12),
      subtext: String(obj.subtext || "").trim().slice(0, L === "en" ? 90 : 40),
      text: String(obj.text).trim(),
    },
  };
}

// 生成一次解读：中文里冒出禁用的 AI 腔句式，就自动重写一次
export async function roast(imageDataUrl, extra) {
  let result = await callAI(imageDataUrl, extra);
  const r = result.reading;
  const bad = lang.current === "zh" && (r.subtext + r.text).match(BANNED_ZH);
  if (bad) {
    try { result = await callAI(imageDataUrl, (extra || "") + `上一版用了禁用的句式“${bad[0]}”，请保持同样的犀利程度重写，subtext 和 text 都不要出现“不是……是……”“仿佛”这类句式。`); } catch (e) {}
  }
  return result;
}

export async function translateAI(src, to) {
  const body = {
    model: CONFIG.model, temperature: 0.3,
    messages: [
      { role: "system", content: `你是一位懂网络梗的译者。把用户给的 JSON 里 subtext、tag、text、label 四个值翻译成${LANG_NAME[to]}。这是一段对朋友圈的毒舌吐槽，译文要保留原来的刻薄、好笑和口语感，像${LANG_NAME[to]}母语者自己写的吐槽，不要翻译腔，不要变温和，不要增删内容。不用破折号。只输出同样结构的 JSON：{"subtext":"...","tag":"...","text":"...","label":"..."}` },
      { role: "user", content: JSON.stringify(src) },
    ],
  };
  const res = await post(body);
  if (res.statusCode < 200 || res.statusCode >= 300) throw new Error(t("trFail"));
  const m = contentOf(res).match(/\{[\s\S]*\}/);
  if (!m) throw new Error(t("trFail"));
  let o; try { o = JSON.parse(m[0]); } catch (e) { throw new Error(t("trFail")); }
  if (!o.text) throw new Error(t("trFail"));
  return { subtext: String(o.subtext || ""), tag: String(o.tag || src.tag), text: String(o.text).trim(), label: String(o.label || src.label) };
}
