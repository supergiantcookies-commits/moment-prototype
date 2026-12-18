// Moment 中转函数（阿里云函数计算 FC 3.0，Node.js 20 内置运行时，HTTP 触发器）
// 作用：网页 → 这个函数 → 千问 / 智谱。密钥放在函数的环境变量里，不会出现在网页中。
const ALLOWED_ORIGINS = [
  "https://supergiantcookies-commits.github.io",
];
// 微信小程序发请求时不带 Origin，而是带 Referer：https://servicewechat.com/{AppID}/{版本}/page-frame.html
// 开发者工具里用测试号时 AppID 是 touristappid。以后有了正式 AppID，可以把下面括号里的规则换成自己的 AppID，只放行自己的小程序。
const MINIPROGRAM_REFERER = /^https:\/\/servicewechat\.com\/(wx[0-9a-f]{16}|touristappid)\//i;
// 按顺序尝试，某一家忙（429）或出错就换下一家。没填对应密钥的会自动跳过。
// - 千问 qwen3.5-flash：阿里云百炼，环境变量 DASHSCOPE_API_KEY
// - 智谱 glm-4.6v-flash（免费）/ glm-4.6v-flashx（付费，很便宜）：环境变量 ZHIPU_API_KEY
const PROVIDERS = [
  { name: "qwen3.5-flash", url: "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions",
    keyEnv: "DASHSCOPE_API_KEY", extra: { enable_thinking: false } },
  { name: "glm-4.6v-flash", url: "https://open.bigmodel.cn/api/paas/v4/chat/completions",
    keyEnv: "ZHIPU_API_KEY", extra: { thinking: { type: "disabled" } } },
  { name: "glm-4.6v-flashx", url: "https://open.bigmodel.cn/api/paas/v4/chat/completions",
    keyEnv: "ZHIPU_API_KEY", extra: { thinking: { type: "disabled" } } },
];
const DEADLINE_MS = 50 * 1000; // 留出余量，函数超时设的是 60 秒
// 简单防滥用：同一个 IP 每小时最多 40 次（只在函数实例内存里计数，够应付十来个人的试用）
const PER_IP_PER_HOUR = 40;
const hits = new Map();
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
  const fromMiniProgram = !origin && MINIPROGRAM_REFERER.test(headers["referer"] || "");
  if (!ALLOWED_ORIGINS.includes(origin) && !fromMiniProgram) return { statusCode: 403, headers: cors, body: '{"error":"forbidden origin"}' };

  const ip = req.requestContext?.http?.sourceIp || headers["x-forwarded-for"] || "unknown";
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter(t => now - t < 3600 * 1000);
  if (recent.length >= PER_IP_PER_HOUR) return { statusCode: 429, headers: cors, body: '{"error":{"type":"rate_limited","message":"用得太频繁了，过一会儿再试"}}' };
  recent.push(now); hits.set(ip, recent);

  const raw = req.isBase64Encoded ? Buffer.from(req.body || "", "base64").toString("utf8") : (req.body || "");
  if (raw.length > MAX_BODY) return { statusCode: 413, headers: cors, body: '{"error":"too large"}' };

  let payload;
  try { payload = JSON.parse(raw); } catch { return { statusCode: 400, headers: cors, body: '{"error":"bad json"}' }; }
  delete payload.stream;
  const started = Date.now();
  let last = { status: 502, text: '{"error":{"message":"AI 暂时不可用"}}' };

  delete payload.thinking;
  const available = PROVIDERS.filter(p => process.env[p.keyEnv]);
  const attempts = [];
  for (const p of available) {
    if (Date.now() - started > DEADLINE_MS) break;
    const body = { ...payload, model: p.name, ...p.extra };
    try {
      const r = await fetch(p.url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + process.env[p.keyEnv] },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(Math.max(5000, DEADLINE_MS - (Date.now() - started))),
      });
      const text = await r.text();
      if (r.ok) return { statusCode: 200, headers: { ...cors, "Content-Type": "application/json; charset=utf-8", "X-Moment-Model": p.name }, body: text };
      last = { status: r.status, text };
      console.log(`model ${p.name} -> ${r.status} ${text.slice(0, 300)}`);
      const code = extractCode(text);
      attempts.push({ model: p.name, status: r.status, code });
      // 内容安全审核拦截：换模型大概率也一样，直接告诉网页
      if (isContentFiltered(r.status, code, text)) {
        return { statusCode: 422, headers: { ...cors, "Content-Type": "application/json; charset=utf-8" },
          body: JSON.stringify({ error: { type: "content_filtered", message: "这张照片没通过内容审核", attempts } }) };
      }
    } catch (e) {
      last = { status: 504, text: '{"error":{"message":"AI 响应超时"}}' };
      attempts.push({ model: p.name, status: 504, code: e.name });
      console.log(`model ${p.name} -> ${e.name} ${e.message}`);
    }
  }
  // 所有模型都失败：判断是“忙”还是别的问题（例如余额不足、额度用完）
  const isQuota = x => /^(1113|AllocationQuota|Arrearage)/.test(String(x.code)) || x.status === 402;
  const busy = attempts.some(x => x.status === 429 && !isQuota(x));
  const quota = attempts.some(x => isQuota(x) || x.status === 403);
  const type = !available.length ? "no_key" : busy ? "busy" : quota ? "quota" : "upstream_error";
  console.log("all failed", JSON.stringify(attempts));
  return { statusCode: busy ? 429 : 502, headers: { ...cors, "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ error: { type, message: last.text.slice(0, 300), attempts } }) };
};

function extractCode(text) {
  try { const j = JSON.parse(text); return String(j.error?.code ?? j.code ?? ""); } catch { return ""; }
}
function isContentFiltered(status, code, text) {
  // 千问：data_inspection_failed / DataInspectionFailed；智谱：1301（contentFilter）
  return /data_inspection|DataInspection|^1301$/i.test(code) || /data_inspection_failed|contentFilter|敏感|不安全|inappropriate/i.test(text);
}
