<template>
  <view :class="['page', 'lang-' + L]">
    <view class="top">
      <view class="wordmark">Moment<text class="dot">.</text><text class="tagname">{{ T.brandTag }}</text></view>
      <view class="lang">
        <view v-for="x in langs" :key="x.id" :class="['l', x.id === L ? 'on' : '']" @tap="switchLang(x.id)">{{ x.label }}</view>
      </view>
    </view>

    <view class="intro">
      <image class="hero" src="/static/kitten.jpg" mode="widthFix" @tap="pick" />
      <view class="h1 serif">{{ T.h1 }}</view>
      <view class="line">{{ T.line }}</view>
      <button class="btn btn-primary choose" hover-class="btn-hover" @tap="pick">
        <image class="ic" src="/static/icons/phone-w.svg" />
        <text>{{ T.choose }}</text>
      </button>
      <view class="hint">{{ T.touchHint }}</view>
    </view>

    <view class="teasers">
      <view class="lbl">{{ T.teasersLbl }}</view>
      <view v-for="i in [0, 1, 2]" :key="i" :class="['teaser', 'tilt' + i]">
        <view class="post">{{ T['tPost' + i] }}</view>
        <view class="sub serif"><text class="b">{{ T.subLbl }}</text>{{ T['tSub' + i] }}</view>
      </view>
    </view>

    <view class="foot" @tap="showPrivacy = true">
      <image class="lock" src="/static/icons/lock.svg" />
      <text>{{ T.privacyLine }}</text>
    </view>

    <view v-if="showPrivacy" class="mask-bg" @tap.self="showPrivacy = false">
      <view class="sheet">
        <view class="h3">{{ T.privacyTitle }}</view>
        <view class="p">{{ T.privacyBody }}</view>
        <view class="small">{{ T.privacySmall }}</view>
        <button class="btn btn-primary" hover-class="btn-hover" @tap="showPrivacy = false">{{ T.gotIt }}</button>
      </view>
    </view>
  </view>
</template>

<script>
import { t, lang, setLang } from "../../common/i18n.js";
import { session, track } from "../../common/store.js";

const KEYS = ["brandTag", "h1", "line", "choose", "touchHint", "teasersLbl", "subLbl", "tPost0", "tPost1", "tPost2", "tSub0", "tSub1", "tSub2",
  "privacyLine", "privacyTitle", "privacyBody", "privacySmall", "gotIt", "navTitle", "photoReadFail", "shareTitle"];

export default {
  data() {
    return {
      L: lang.current,
      langs: [{ id: "zh", label: "中" }, { id: "en", label: "EN" }, { id: "ja", label: "JP" }],
      showPrivacy: false,
      picking: false,
    };
  },
  computed: {
    T() { this.L; const o = {}; KEYS.forEach(k => (o[k] = t(k))); return o; },
  },
  onShow() {
    this.L = lang.current;
    uni.setNavigationBarTitle({ title: t("navTitle") });
  },
  onShareAppMessage() {
    return { title: t("shareTitle"), path: "/pages/index/index" };
  },
  methods: {
    switchLang(l) {
      if (l === this.L) return;
      setLang(l); this.L = l; track("lang_" + l);
      uni.setNavigationBarTitle({ title: t("navTitle") });
    },
    pick() {
      if (this.picking) return;
      this.picking = true;
      uni.chooseMedia({
        count: 1, mediaType: ["image"], sourceType: ["album"], sizeType: ["original"],
        success: res => {
          const f = res.tempFiles && res.tempFiles[0];
          if (!f) return;
          session.pickedPath = f.tempFilePath;
          track("photo");
          uni.navigateTo({ url: "/pages/result/result" });
        },
        fail: e => { if (!/cancel/i.test(e.errMsg || "")) uni.showToast({ title: t("photoReadFail"), icon: "none" }); },
        complete: () => { this.picking = false; },
      });
    },
  },
};
</script>

<style>
.page { min-height: 100vh; display: flex; flex-direction: column; padding: 0 0 env(safe-area-inset-bottom); box-sizing: border-box; animation: appear 0.4s ease-out; }
.top { display: flex; align-items: center; justify-content: space-between; padding: 20rpx 40rpx 0; }
.wordmark { font: italic 700 56rpx/1 Georgia, "Times New Roman", serif; letter-spacing: -3rpx; color: #292622; }
.wordmark .dot { color: #e85d26; font-style: normal; }
.wordmark .tagname { font: 600 26rpx/1 -apple-system, "PingFang SC", sans-serif; font-style: normal; letter-spacing: 1rpx; color: #e85d26; margin-left: 14rpx; vertical-align: middle; }
.intro { display: flex; flex-direction: column; align-items: center; text-align: center; padding: 30rpx 32rpx 0; }
.hero { width: 620rpx; mix-blend-mode: multiply; }
.h1 { font-size: 50rpx; font-weight: 700; line-height: 1.35; letter-spacing: 2rpx; margin-top: 36rpx; color: #2d2824; }
.lang-en .h1 { letter-spacing: 0; }
.line { font-size: 29rpx; margin-top: 16rpx; color: #746b62; letter-spacing: 1rpx; }
.choose { margin-top: 52rpx; height: 108rpx; min-width: 440rpx; font-size: 34rpx; letter-spacing: 3rpx; }
.choose .ic { width: 44rpx; height: 44rpx; }
.hint { margin-top: 20rpx; font-size: 25rpx; color: #857c71; }
.teasers { margin: 64rpx auto 0; width: 670rpx; display: flex; flex-direction: column; gap: 22rpx; }
.teasers .lbl { font-size: 26rpx; color: #756c62; letter-spacing: 4rpx; text-align: center; }
.teaser { background: #fff; border-radius: 8rpx; padding: 22rpx 28rpx 24rpx; box-shadow: 0 4rpx 6rpx rgba(57, 36, 5, 0.04), 0 8rpx 24rpx rgba(66, 43, 11, 0.07); }
.tilt0 { transform: rotate(-1.2deg); } .tilt1 { transform: rotate(0.9deg); } .tilt2 { transform: rotate(-0.6deg); }
.teaser .post { font-size: 25rpx; color: #857c71; }
.teaser .sub { font-size: 31rpx; font-weight: 600; line-height: 1.6; color: #2d2925; margin-top: 6rpx; }
.teaser .sub .b { color: #e85d26; }
.foot { margin-top: auto; padding: 56rpx 32rpx 36rpx; display: flex; align-items: center; justify-content: center; gap: 10rpx; font-size: 24rpx; color: #7b7369; }
.lock { width: 28rpx; height: 28rpx; }
.sheet .p { font-size: 29rpx; line-height: 1.7; }
.sheet .small { font-size: 26rpx; color: #796f65; line-height: 1.7; margin: 24rpx 0 36rpx; }
</style>
