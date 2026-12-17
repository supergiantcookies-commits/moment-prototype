// Moment 中转函数（阿里云函数计算 FC 3.0，Node.js 20 内置运行时，HTTP 触发器）
// 作用：网页 → 这个函数 → 智谱。密钥放在函数的环境变量 ZHIPU_API_KEY 里，不会出现在网页中。
const ALLOWED_ORIGINS = [
  "https://supergiantcookies-commits.github.io",
];
const ZHIPU_URL = "https://open.bigmodel.cn/api/paas/v4/chat/completions";
const MODEL = "glm-4.6v-flash"; // 固定用免费模型，别人拿到中转地址也调不了收费模型
const MAX_BODY = 4 * 1024 * 1024; // 4MB，网页已把照片压到 1280px，正常远小于这个

export const handler = async (event) => {
  const req = JSON.parse(event.toString());
  const method = req.requestContext?.http?.method || "POST";
  const headers = Object.fromEntries(Object.entries(req.headers || {}).map(([k, v]) => [k.toLowerCase(), v]));
  const origin = headers["origin"] || "";
  const allowOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  const cors = {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin",
  };
  if (method === "OPTIONS") return { statusCode: 204, headers: cors, body: "" };
  if (method !== "POST") return { statusCode: 405, headers: cors, body: "" };
  if (!ALLOWED_ORIGINS.includes(origin)) return { statusCode: 403, headers: cors, body: '{"error":"forbidden origin"}' };

  const raw = req.isBase64Encoded ? Buffer.from(req.body || "", "base64").toString("utf8") : (req.body || "");
  if (raw.length > MAX_BODY) return { statusCode: 413, headers: cors, body: '{"error":"too large"}' };

  let payload;
  try { payload = JSON.parse(raw); } catch { return { statusCode: 400, headers: cors, body: '{"error":"bad json"}' }; }
  payload.model = MODEL;
  payload.thinking = { type: "disabled" };
  delete payload.stream;

  const r = await fetch(ZHIPU_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": "Bearer " + process.env.ZHIPU_API_KEY },
    body: JSON.stringify(payload),
  });
  return { statusCode: r.status, headers: { ...cors, "Content-Type": "application/json; charset=utf-8" }, body: await r.text() };
};
