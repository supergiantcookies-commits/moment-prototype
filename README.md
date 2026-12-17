# Moment 网页原型

不替你发，只陪你看。上传一张照片，AI 给出几段不同视角的情绪解读，可以换视角、重新生成、修改文字，存成图文卡片或只留给自己。

- 模型：千问 qwen3.5-flash 优先，忙或没配密钥时依次换智谱 glm-4.6v-flash（免费）、glm-4.6v-flashx
- 发布：推送到 main 后由 GitHub Actions 发布到 GitHub Pages
- 密钥：放在阿里云函数计算的中转函数里（见 proxy/aliyun-fc-index.mjs），网页里没有密钥。
- 没有密钥时网页处于演示模式，显示的是示例文字。
