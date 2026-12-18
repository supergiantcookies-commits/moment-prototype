import { I18N } from "./i18n-data.js";

// 小程序版和网页版不一样的文案（盖在网页版文案上面）
const MP = {
  zh: {
    privacyBody: "选好截图后，小程序会先缩小图片，再把它发送到云端模型解读。每次“换个角度再毒”，也会重新发送这张截图。",
    privacySmall: "解读只拆穿动态里的表演和处境，不嘲笑长相缺陷，结论纯属娱乐。截图里的头像、名字和人脸会自动打上马赛克，漏掉的可以点“手动加码”补上。分享卡片前，也请想一想对方是否介意。爱心记录只保存在这台手机的微信里。",
    errNetwork: "连不上 AI 接口，可能是网络问题，或者接口地址还没加进小程序的合法域名。再试一次。",
    touchHint: "从相册里选一张截图",
    saveAlbum: "存到相册", sendFriend: "发给朋友", saved: "已存到相册",
    needAlbum: "需要允许保存到相册，才能把卡片存下来", goSetting: "去设置", cancel: "取消",
    cardHintMp: "点图片可以放大，长按也能保存或转发", cardMaking: "正在画卡片", cardFail: "卡片没画出来，再试一次",
    navTitle: "朋友圈毒舌解读", shareTitle: "这条朋友圈，到底想说什么？丢张截图让它毒舌一下",
  },
  en: {
    privacyBody: "When you pick a screenshot, the mini program shrinks it and sends it to a cloud model. Each “Roast it again” sends it once more.",
    privacySmall: "Roasts go after the show people put on, never mocking how they look. It's all for fun. Avatars, names and faces get blurred automatically, and you can blur anything missed by hand. Before you share a card, think about whether the poster would mind. Hearts stay on this phone only.",
    errNetwork: "Can't reach the AI service. It may be the network, or the service address isn't on the mini program's allowed list yet. Try again.",
    saveAlbum: "Save to Photos", sendFriend: "Send to a friend", saved: "Saved to Photos",
    needAlbum: "Allow saving to Photos to keep the card", goSetting: "Settings", cancel: "Cancel",
    cardHintMp: "Tap to enlarge. Long-press to save or forward", cardMaking: "Drawing the card", cardFail: "Couldn't draw the card. Try again",
    navTitle: "Post Roast", shareTitle: "What is this post really saying? Drop a screenshot and get it roasted",
  },
  ja: {
    privacyBody: "スクショを選ぶと、ミニプログラムが縮小してからクラウドのモデルに送ります。「別の角度でもう一回」を押すたびに、もう一度送ります。",
    privacySmall: "解読は投稿の「演出」を突っ込むだけで、見た目の欠点は笑いません。あくまでネタとして楽しんでください。アイコン、名前、顔は自動でぼかし、漏れた所は「手動でぼかす」で追加できます。カードをシェアする前に、投稿した人が嫌がらないか一度考えてください。ハートの記録はこのスマホの中だけに保存されます。",
    errNetwork: "AI サービスにつながりません。ネットワークの問題か、接続先がまだ許可リストに入っていない可能性があります。もう一度試してください。",
    saveAlbum: "写真に保存", sendFriend: "友達に送る", saved: "写真に保存しました",
    needAlbum: "カードを保存するには、写真への保存を許可してください", goSetting: "設定へ", cancel: "キャンセル",
    cardHintMp: "タップで拡大、長押しで保存や転送もできます", cardMaking: "カードを描いています", cardFail: "カードを描けませんでした。もう一度試してください",
    navTitle: "投稿毒舌解読", shareTitle: "この投稿、本当は何が言いたいの？スクショで毒舌解読",
  },
};
for (const k of Object.keys(MP)) Object.assign(I18N[k], MP[k]);

export const LANGS = ["zh", "en", "ja"];

function detect() {
  try { const s = uni.getStorageSync("roast_lang"); if (LANGS.includes(s)) return s; } catch (e) {}
  let n = "zh";
  try { n = (uni.getAppBaseInfo ? uni.getAppBaseInfo().language : uni.getSystemInfoSync().language) || "zh"; } catch (e) {}
  n = n.toLowerCase();
  return n.startsWith("ja") ? "ja" : n.startsWith("zh") ? "zh" : "en";
}

export const lang = { current: detect() };

export function setLang(l) {
  lang.current = l;
  try { uni.setStorageSync("roast_lang", l); } catch (e) {}
}

export function t(key, vars) {
  let s = (I18N[lang.current] && I18N[lang.current][key]) ?? I18N.zh[key] ?? key;
  if (vars) for (const k in vars) s = s.replace("{" + k + "}", vars[k]);
  return s;
}
