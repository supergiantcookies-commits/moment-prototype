// 小程序里所有“画图”的活都在页面上一块藏起来的 canvas（type="2d"）里做：压缩截图、打马赛克、画卡片。
const api = typeof wx !== "undefined" ? wx : uni;

export function getCanvas(vm, selector) {
  return new Promise((resolve, reject) => {
    uni.createSelectorQuery().in(vm).select(selector).fields({ node: true, size: true }).exec(res => {
      const node = res && res[0] && res[0].node;
      node ? resolve(node) : reject(new Error("canvas not found"));
    });
  });
}

export function loadImage(canvas, src) {
  return new Promise((resolve, reject) => {
    const img = canvas.createImage();
    img.onload = () => resolve(img);
    img.onerror = e => reject(e);
    img.src = src;
  });
}

export function exportJpg(canvas, quality = 0.9) {
  return new Promise((resolve, reject) => {
    api.canvasToTempFilePath({
      canvas, fileType: "jpg", quality,
      x: 0, y: 0, width: canvas.width, height: canvas.height,
      destWidth: canvas.width, destHeight: canvas.height,
      success: r => resolve(r.tempFilePath), fail: reject,
    });
  });
}

export function toDataUrl(path) {
  const b64 = api.getFileSystemManager().readFileSync(path, "base64");
  return "data:image/jpeg;base64," + b64;
}

export function imageInfo(src) {
  return new Promise((resolve, reject) => uni.getImageInfo({ src, success: resolve, fail: reject }));
}

// 截图又长又细，最长边放到 1800，保证字看得清
export async function compress(canvas, path, maxSide = 1800, quality = 0.85) {
  const info = await imageInfo(path);
  const scale = Math.min(1, maxSide / Math.max(info.width, info.height));
  const w = Math.round(info.width * scale), h = Math.round(info.height * scale);
  const img = await loadImage(canvas, path);
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const out = await exportJpg(canvas, quality);
  return { path: out, w, h };
}

// 打马赛克：boxes 是 0 到 1000 的相对坐标 [x1,y1,x2,y2]
export async function pixelate(canvas, path, w, h, boxes) {
  const img = await loadImage(canvas, path);
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0, w, h);
  const block = Math.max(10, Math.round(Math.max(w, h) / 70));
  for (const [a, b, c, d] of boxes) {
    const x = Math.max(0, Math.floor(a / 1000 * w)), y = Math.max(0, Math.floor(b / 1000 * h));
    const bw = Math.min(w - x, Math.ceil((c - a) / 1000 * w)), bh = Math.min(h - y, Math.ceil((d - b) / 1000 * h));
    if (bw < 2 || bh < 2) continue;
    const data = ctx.getImageData(x, y, bw, bh), px = data.data;
    for (let by = 0; by < bh; by += block) {
      for (let bx = 0; bx < bw; bx += block) {
        const ex = Math.min(bx + block, bw), ey = Math.min(by + block, bh);
        let r = 0, g = 0, bl = 0, n = 0;
        for (let yy = by; yy < ey; yy++) for (let xx = bx; xx < ex; xx++) { const i = (yy * bw + xx) * 4; r += px[i]; g += px[i + 1]; bl += px[i + 2]; n++; }
        r = r / n | 0; g = g / n | 0; bl = bl / n | 0;
        for (let yy = by; yy < ey; yy++) for (let xx = bx; xx < ex; xx++) { const i = (yy * bw + xx) * 4; px[i] = r; px[i + 1] = g; px[i + 2] = bl; px[i + 3] = 255; }
      }
    }
    ctx.putImageData(data, x, y);
  }
  return exportJpg(canvas, 0.9);
}
