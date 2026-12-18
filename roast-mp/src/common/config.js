// 后端接口放在这一个文件里，以后换成自己的域名、微信云开发或别的服务，只改这里。
// 现在和 Moment 网页版共用阿里云中转（华东1 杭州），中转里藏着千问和智谱的密钥，小程序里不含任何密钥。
// 注意：正式上线前，微信要求接口域名在公众平台“开发管理 → 服务器域名 → request 合法域名”里登记，
// 并且域名要有 ICP 备案。阿里云给的 fcapp.run 默认域名只适合开发者工具和真机调试。
export const CONFIG = {
  endpoint: "https://moment-proxy-nmtmdmkilz.cn-hangzhou.fcapp.run",
  model: "glm-4.6v-flash", // 中转会按自己的顺序换模型，这里只是占位
  timeout: 60000,
};
