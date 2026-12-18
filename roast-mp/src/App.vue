<script>
export default {
  onLaunch() {},
};
</script>

<style>
/* 全局样式：沿用 DESIGN.md 的纸白、暖黑、品牌橘 */
page {
  background: #fdfbf6;
  color: #302b26;
  font-family: -apple-system, "PingFang SC", "Hiragino Sans GB", sans-serif;
  font-size: 32rpx;
  line-height: 1.55;
  -webkit-font-smoothing: antialiased;
}
.serif { font-family: "Songti SC", "STSong", "Noto Serif CJK SC", serif; }
.lang-en .serif { font-family: Georgia, "Times New Roman", "Songti SC", serif; }
.lang-ja .serif { font-family: "Hiragino Mincho ProN", "Yu Mincho", "Songti SC", serif; }
button::after { border: none; }
.btn {
  display: flex; align-items: center; justify-content: center; gap: 16rpx;
  height: 100rpx; border-radius: 100rpx; font-size: 31rpx; padding: 0 36rpx; margin: 0;
  line-height: 1.3; box-sizing: border-box;
}
.btn-primary { color: #fff; background: #e85d26; font-weight: 600; box-shadow: 0 8rpx 28rpx rgba(184, 74, 27, 0.09); }
.btn-ghost { color: #302b26; background: #fffefa; border: 1px solid #e3dcd2; }
.btn-hover { transform: scale(0.96); opacity: 0.92; }
.btn .ic { width: 40rpx; height: 40rpx; }
.lang { display: flex; background: #f1ede5; border-radius: 40rpx; padding: 6rpx; }
.lang .l { min-width: 64rpx; height: 56rpx; line-height: 56rpx; text-align: center; padding: 0 14rpx; border-radius: 32rpx; font-size: 24rpx; font-weight: 600; color: #7a7066; }
.lang .l.on { background: #fff; color: #302b26; box-shadow: 0 2rpx 6rpx rgba(58, 42, 26, 0.12); }
.mask-bg { position: fixed; left: 0; right: 0; top: 0; bottom: 0; background: rgba(38, 31, 26, 0.32); z-index: 20; display: flex; align-items: flex-end; }
.sheet {
  width: 100%; background: #fdfbf6; border-radius: 48rpx 48rpx 0 0; box-sizing: border-box;
  padding: 44rpx 40rpx calc(40rpx + env(safe-area-inset-bottom)); animation: up 0.25s ease-out;
}
.sheet .h3 { font-size: 38rpx; font-weight: 600; margin-bottom: 28rpx; }
@keyframes up { from { transform: translateY(40rpx); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
@keyframes appear { from { opacity: 0; transform: translateY(16rpx); } to { opacity: 1; transform: translateY(0); } }
</style>
