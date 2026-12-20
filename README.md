# reciteHub

[打开网站](https://mikelmiller113-oss.github.io/reciteHub/) · [查看源码](./source/)

猫咪书桌主题的英语闪卡网站。内置 200 张卡片，支持翻面、发音、重点复习和图片识别。学习记录保存在当前浏览器里。

## 本地开发

使用 Node.js 22.12+ 或 24。在仓库根目录运行以下命令。

```sh
cd source
npm ci
npm run dev
```

在 source 目录执行 `npm run build` 生成单文件离线版 `dist/index.html`。将环境变量 `WEB_BUILD` 设为 `1` 再构建，可拆分静态资源并按需加载 OCR 模型。线上版额外使用 WebP 压缩插画。

## 项目结构

- 根目录的 index.html 和 assets 是 GitHub Pages 发布文件。修改源码后需重新构建并更新发布文件。
- source/main.tsx 管理学习、收藏和导入流程。
- source/Kitten.tsx 控制猫咪动画。
- source/cards.json 保存英文、音标、词性、释义及双语例句。
- source/services/ocrTranslate.ts 提供本地 OCR 和可选的在线翻译。请勿将 API 密钥提交到仓库。
