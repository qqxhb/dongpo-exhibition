# 搜索发现、分享预览与配图维护

## 先让人愿意点开，再让内容接得住

README 用展览价值、真实首页与展厅截图、明确入口介绍项目；首页用三个处境对应具体作品。单篇页提供完整原文与已有创作背景，同时邀请访客继续观展。这样从仓库、分享链接或作品搜索进入的用户，都能直接读到与入口承诺一致的内容。

没有添加编造的用户数量、评价、排名，也没有用不属于本项目的图片代替真实展厅。

## 已完成

- 首页、3D、作品目录和 17 个单篇共 20 个可直接访问的静态页面。
- 每页提供描述性标题、内容描述、自身 canonical URL、`index,follow,max-image-preview:large`。
- 首页与目录使用 CollectionPage / ItemList，单篇用 WebPage / CreativeWork / BreadcrumbList 标注已有内容；不冒充实体展馆、限时活动或用户评分，也不承诺富媒体搜索结果。
- Open Graph 与 Twitter 卡片提供绝对地址、JPEG 图片尺寸及图片说明。首页分享封面为 1200×630，3D 用 1200×675 的真实展厅截图。
- 首页预览图使用可抓取的 `<img>`、说明性 alt、宽高与图片说明，并延迟加载；三张 JPEG 都控制在 100KB 以内。
- 内部链接串起首页、目录、单篇、相邻作品与 3D 文字阅读。图片和正文均不依赖第三方图床或浏览器执行 JavaScript 才出现。
- `sitemap.xml` 只列正式地址，不把章节锚点、`index.html` 别名和文字模式参数重复列入。

## GitHub Pages 子路径的边界

本站位于 `https://qqxhb.github.io/dongpo-exhibition/`，不是域名根目录。项目中的 `robots.txt` 无法代替域名根的 `https://qqxhb.github.io/robots.txt`，因此本次没有添加一个看似有效、实际不起根级作用的文件。站内提供 sitemap 链接及 robots 元信息。

搜索引擎可沿公开链接发现页面。想进一步确认 Google 的抓取与索引情况，网站所有者可以：

1. 在 Search Console 添加并验证本项目的 URL 前缀属性。
2. 提交 `https://qqxhb.github.io/dongpo-exhibition/sitemap.xml`。
3. 用 URL 检查工具查看首页及典型作品页的抓取结果，再根据真实搜索词、展示和点击情况调整介绍。

本次未操作站长账户或自动提交。sitemap、结构化数据和独立页面是内容发现的基础，不保证收录、排名、独立搜索展示或分享客户端采用指定卡片。Open Graph 是分享展示元信息，不能等同于搜索排名信号。

## 后续获客内容

可以围绕已存在的内容制作真实的作品介绍，例如“遇到风雨，读一首《定风波》”“中秋时，从《水调歌头》走近苏轼”，直接链接到对应作品页，再邀请读者完整观展。这些是可执行的内容方向，不代表已经对外发布或已经带来访问量。

先观察哪些入口被使用、读者是否继续浏览，再决定是否新增逐字注释、白话译文或音频。现在的页面只承诺已有的原文与背景。

## 更新方式

诗文由 `3d/data.js` 生成单篇页；主展览保留自身正文。修改数据并同步主展览后执行：

```sh
node scripts/build-discovery.cjs
node --test tests/site.test.cjs
```

`scripts/build-discovery.cjs` 维护所有页面元信息和 sitemap；不要直接修改生成页。永久 URL 的 slug 映射保持稳定，已有分享链接才不会失效。页面结构变化后可用 `scripts/capture-previews.cjs` 重拍 JPEG。真实截图与封面均由本项目页面及矢量资产生成。

## 官方参考

- [Google：图片 SEO 最佳实践](https://developers.google.com/search/docs/appearance/google-images)
- [Google：描述性标题链接](https://developers.google.com/search/docs/appearance/title-link)
- [Google：创建与提交 sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)
- [Google：robots.txt 的作用与位置](https://developers.google.com/search/docs/crawling-indexing/robots/intro)
