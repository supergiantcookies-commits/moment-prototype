// Moment 中转函数（阿里云函数计算 FC 3.0，Node.js 20 内置运行时，HTTP 触发器）
// 作用：网页 → 这个函数 → 智谱。密钥放在函数的环境变量 ZHIPU_API_KEY 里，不会出现在网页中。
const ALLOWED_ORIGINS = [
  "https://supergiantcookies-commits.github.io",
];
const ZHIPU_URL = "https://open.bigmodel.cn/api/paas/v4/chat/completions";
// 先试免费模型；免费的忙（429）就换便宜的付费模型 glm-4.6v-flashx（每次约 0.002 元）。
// 付费的损失上限 = 智谱账户里充的钱，所以只充少量即可。
const MODELS = ["glm-4.6v-flash", "glm-4.6v-flashx", "glm-4.6v-flashx"];
const DEADLINE_MS = 50 * 1000; // 留出余量，函数超时设的是 60 秒
// 简单防滥用：同一个 IP 每小时最多 40 次（只在函数实例内存里计数，够应付十来个人的试用）
const PER_IP_PER_HOUR = 40;
const hits = new Map();
const sleep = ms => new Promise(r => setTimeout(r, ms));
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

  const ip = req.requestContext?.http?.sourceIp || headers["x-forwarded-for"] || "unknown";
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter(t => now - t < 3600 * 1000);
  if (recent.length >= PER_IP_PER_HOUR) return { statusCode: 429, headers: cors, body: '{"error":{"message":"用得太频繁了，过一会儿再试"}}' };
  recent.push(now); hits.set(ip, recent);

  const raw = req.isBase64Encoded ? Buffer.from(req.body || "", "base64").toString("utf8") : (req.body || "");
  if (raw.length > MAX_BODY) return { statusCode: 413, headers: cors, body: '{"error":"too large"}' };

  let payload;
  try { payload = JSON.parse(raw); } catch { return { statusCode: 400, headers: cors, body: '{"error":"bad json"}' }; }
  delete payload.stream;
  const started = Date.now();
  let last = { status: 502, text: '{"error":{"message":"AI 暂时不可用"}}' };

  for (const model of MODELS) {
    if (Date.now() - started > DEADLINE_MS) break;
    const body = { ...payload, model, thinking: { type: "disabled" } };
    try {
      const r = await fetch(ZHIPU_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + process.env.ZHIPU_API_KEY },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(Math.max(5000, DEADLINE_MS - (Date.now() - started))),
      });
      const text = await r.text();
      if (r.ok) return { statusCode: 200, headers: { ...cors, "Content-Type": "application/json; charset=utf-8", "X-Moment-Model": model }, body: text };
      last = { status: r.status, text };
      console.log(`model ${model} -> ${r.status} ${text.slice(0, 200)}`);
      if (r.status === 401 || r.status === 400) break; // 密钥或请求问题，换模型也没用
    } catch (e) {
      last = { status: 504, text: '{"error":{"message":"AI 响应超时"}}' };
      console.log(`model ${model} -> ${e.name} ${e.message}`);
    }
    await sleep(800);
  }
  return { statusCode: last.status, headers: { ...cors, "Content-Type": "application/json; charset=utf-8" }, body: last.text };
};
