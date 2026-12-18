# Moment 网页原型

> **接手开发的 AI 助手请先读 [HANDOFF.md](HANDOFF.md)**，里面有产品定位、研究结论、架构、部署方式、已知问题和工作约定。背景资料在 [docs/](docs/) 目录。
>
> 在线体验：https://supergiantcookies-commits.github.io/moment-prototype/

不替你发，只陪你看。上传一张照片，AI 给出一段情绪解读，可以换个视角、修改文字、点爱心，存成图文卡片或只留给自己。

- 模型：千问 qwen3.5-flash 优先，忙或没配密钥时依次换智谱 glm-4.6v-flash（免费）、glm-4.6v-flashx
- 发布：推送到 main 后由 GitHub Actions 发布到 GitHub Pages
- 密钥：放在阿里云函数计算的中转函数里（见 proxy/aliyun-fc-index.mjs），网页里没有密钥。
- 没有密钥时网页处于演示模式，显示的是示例文字。

## 毒舌版（内测）

`roast/index.html` 是基于 Moment 改出来的独立页面：上传一张朋友圈截图，AI 用犀利毒舌的口吻拆穿潜台词，给一个“XX指数”，可以点爱心、改文字、存成卡片。和 Moment 共用同一个阿里云中转函数（不需要重新部署），爱心记录单独存在 `roast_likes`。

- 在线体验：https://supergiantcookies-commits.github.io/moment-prototype/roast/
- 人格和提示词说明：[docs/roast-persona.md](docs/roast-persona.md)
