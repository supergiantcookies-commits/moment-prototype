# Moment 网页原型

不替你发，只陪你看。上传一张照片，AI 给出几段不同视角的情绪解读，可以换视角、重新生成、修改文字，存成图文卡片或只留给自己。

- 模型：智谱 GLM-4.6V-Flash（免费）
- 发布：推送到 main 后由 GitHub Actions 发布到 GitHub Pages
- 密钥：在仓库 Settings → Secrets and variables → Actions 里添加 `ZHIPU_API_KEY`，发布时写入网页。注意：发布后的网页源码里能看到密钥，请只私下分享链接，智谱账户不要充值。
- 没有密钥时网页处于演示模式，显示的是示例文字。
