# 东坡 · 苏轼诗词展

> 他把人生的起落，写成了我们的日常。

[![东坡苏轼诗词线上展览：山水月色与一蓑烟雨任平生](assets/images/dongpo-exhibition-cover.jpg)](https://qqxhb.github.io/dongpo-exhibition/)

**十七篇诗文，六幕人生。读他的诗，也在诗里遇见自己。**

从雪泥鸿爪到黄州赤壁，从西湖的雨到岭南的风。这里把苏轼的十五首诗词与两篇文章，放回他的人生里：不只有熟悉的名句，还有写下这些句子时，他正在经历的悲欢。

**[开始观展](https://qqxhb.github.io/dongpo-exhibition/) · [走进 3D 展厅](https://qqxhb.github.io/dongpo-exhibition/3d/) · [选一篇读](https://qqxhb.github.io/dongpo-exhibition/poems/)**

无需登录。手机可以直接阅读，电脑可以慢慢逛；不支持 3D 的设备也能完整读完全部作品。

## 先看一眼

| 循着诗文，读懂他的一生 | 走进山水与月色 |
| --- | --- |
| [![东坡诗词展首页：深色山水、月亮与清晰的观展入口](assets/images/dongpo-exhibition-home.jpg)](https://qqxhb.github.io/dongpo-exhibition/) | [![东坡 3D 展厅实景：中央诗碑与环绕的诗文展墙](assets/images/dongpo-3d-hall.jpg)](https://qqxhb.github.io/dongpo-exhibition/3d/) |

以上为项目真实页面截图；点击图片即可进入对应体验。

## 今天，想读哪一个东坡？

- **遇到风雨时**：[《定风波·莫听穿林打叶声》](https://qqxhb.github.io/dongpo-exhibition/poems/ding-feng-bo/)——一蓑烟雨任平生。
- **想念远方的人时**：[《水调歌头·明月几时有》](https://qqxhb.github.io/dongpo-exhibition/poems/shui-diao-ge-tou/)——但愿人长久，千里共婵娟。
- **想换个角度时**：[《题西林壁》](https://qqxhb.github.io/dongpo-exhibition/poems/ti-xi-lin-bi/)——不识庐山真面目，只缘身在此山中。

[查看全部 17 篇原文与创作背景](https://qqxhb.github.io/dongpo-exhibition/poems/)。每篇都有独立链接，方便收藏和分享；也可从作品页回到完整展览，继续了解那段人生。

## 可以在这里做什么

- **沿着六幕人生观展**：雪泥、湖山、赤壁、庐山、岭南与归，让诗文与苏轼的起落彼此照见。
- **找一句熟悉的诗**：按作品名、词牌或正文诗句检索，直接跳到作品。
- **在展厅里停一停**：3D 自由漫游、点击展品近读，也可切到[纯文字展厅](https://qqxhb.github.io/dongpo-exhibition/3d/?view=text)。
- **借四句东坡给自己**：完成“东坡四问”，留下此刻选择的句谱；也可以随机拈一枚诗签。
- **把喜欢的内容带走**：单首、单篇、整幕或全展生成长图，包含《前赤壁赋》《记承天寺夜游》。
- **分几次慢慢读**：字号、横排设置和阅读位置保存在当前浏览器；再次访问可选择继续上次阅读。

3D 操作：`WASD` / 方向键行走，拖动转视角，点击展品或靠近后按 `E` / `Enter` 近读，`Esc` 返回。触屏支持拖动视角与屏幕方向键。引擎在进入漫游后加载；加载失败会切到文字阅读。

## 本地运行与部署

纯静态 HTML / CSS / JavaScript，无运行时第三方服务、无需安装包或构建。下载完整仓库后，可双击 `index.html` 打开；开发预览建议：

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

访问 [本地预览](http://127.0.0.1:4173/)。正式站点由 `main` 分支的 GitHub Pages 自动部署。

## 内容、配图与搜索发现

- 诗、词、文按通行本录入，年份与地点沿用站内年谱标注；个别字句存在版本差异。导读展示写作背景，不提供逐字注释或白话译文。
- 首页和 3D 配图为项目真实截图，分享封面沿用本站山水与印章设计，不依赖第三方图床。
- 17 篇作品提供无需 JavaScript 的静态阅读页；全站补充独立标题、描述、canonical、Open Graph / Twitter 分享卡和结构化数据。
- [站点地图](https://qqxhb.github.io/dongpo-exhibition/sitemap.xml)包含首页、3D 展厅、作品目录与 17 个单篇地址。网站所有者可在 Search Console 验证后提交；当前未代为提交，也不保证收录或排名。
- 详细维护说明见 [搜索与分享说明](docs/discovery.md)；产品判断与上一轮体验优化见 [产品评审](docs/product-review.md)。

## 维护与验证

| 路径 | 用途 |
| --- | --- |
| `index.html` / `assets/` | 主展览、观展导航、阅读工具、配图 |
| `3d/data.js` | 3D 与独立阅读页共用的诗文数据 |
| `3d/` | 文字展厅与按需加载的 3D 引擎 |
| `poems/` | 已生成的作品目录和 17 篇静态阅读页 |
| `scripts/build-discovery.cjs` | 生成阅读页、元信息与站点地图 |
| `scripts/capture-previews.cjs` | 重拍真实页面与分享封面 |

修改诗文数据后，保持主展览正文同步，再执行：

```sh
node scripts/build-discovery.cjs
node --test tests/site.test.cjs
```

浏览器回归和配图重拍需环境中可解析 `playwright` 包；macOS 默认使用已安装的 Google Chrome，其他平台使用 Playwright Chromium：

```sh
node tests/browser-smoke.cjs
node scripts/capture-previews.cjs
```

浏览器回归会自建并关闭临时服务，验证桌面与移动视口、检索、阅读偏好、互动、导出与 3D 降级。测试截图默认输出至系统临时目录 `dongpo-review`。真实 iPhone、Safari、微信内置浏览器与低端 Android 的表现仍需真机验证。
