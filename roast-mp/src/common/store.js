// 本机存储：爱心记录和使用计数，只存在这台手机的微信里（和网页版用一样的键名，方便以后对照）
export function loadLikes() { try { return JSON.parse(uni.getStorageSync("roast_likes") || "[]"); } catch (e) { return []; } }
function saveLikes(l) { try { uni.setStorageSync("roast_likes", JSON.stringify(l.slice(0, 300))); } catch (e) {} }
const likeKey = r => r.tag + "|" + r.text;
export function isLiked(r) { return !!r && loadLikes().some(x => x.key === likeKey(r)); }
export function toggleLike(r, mood) {
  if (!r) return false;
  const list = loadLikes(), k = likeKey(r), idx = list.findIndex(x => x.key === k);
  if (idx >= 0) { list.splice(idx, 1); track("unlike"); }
  else { list.unshift({ key: k, t: Date.now(), tag: r.tag, score: mood, subtext: r.subtext, text: r.text }); track("like"); }
  saveLikes(list);
  return idx < 0;
}
export function track(ev) {
  try { const s = JSON.parse(uni.getStorageSync("roast_stats") || "{}"); s[ev] = (s[ev] || 0) + 1; uni.setStorageSync("roast_stats", JSON.stringify(s)); } catch (e) {}
}

// 两个页面之间传当前选的截图
export const session = { pickedPath: "", pickedW: 0, pickedH: 0 };
