# Moment 网页原型

> **接手开发的 AI 助手请先读 [HANDOFF.md](HANDOFF.md)**，里面有产品定位、研究结论、架构、部署方式、已知问题和工作约定。背景资料在 [docs/](docs/) 目录。
>
> 在线体验：https://supergiantcookies-commits.github.io/moment-prototype/

不替你发，只陪你看。上传一张照片，AI 给出一段情绪解读，可以换个视角、修改文字、点爱心，存成图文卡片或只留给自己。

- 模型：千问 qwen3.5-flash 优先，忙或没配密钥时依次换智谱 glm-4.6v-flash（免费）、glm-4.6v-flashx
- 发布：推送到 main 后由 GitHub Actions 发布到 GitHub Pages
- 密钥：放在阿里云函数计算的中转函数里（见 proxy/aliyun-fc-index.mjs），网页里没有密钥。
- 没有密钥时网页处于演示模式，显示的是示例文字。

## 毒舌版已拆出去

毒舌版（网页版 + 微信小程序）已于 2026-12-19 搬到独立仓库 [Moment_Dushe-version（毒舌朋友圈）](https://github.com/supergiantcookies-commits/Moment_Dushe-version)，新网址 https://supergiantcookies-commits.github.io/Moment_Dushe-version/ 。这里的 `roast/index.html` 只留一个跳转页，老链接还能用。两边仍共用同一个阿里云中转函数（`proxy/aliyun-fc-index.mjs`），改中转时两个仓库的副本一起改。
