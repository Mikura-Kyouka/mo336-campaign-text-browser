# 心灵终结 3.3.6 战役文本

从本机安装读取和对照《心灵终结》3.3.6 的战役文本。支持 78 个剧情关和 19 个特殊行动，可按关搜索中英文、跳转阶段、隐藏中文和查看文本来源。使用时需要自行准备游戏文件。可从[心灵终结官方下载页](https://mentalomega.com/index.php?page=download)获取模组与简体中文补丁。

本项目是非官方的玩家工具，与 EA、其许可方及 Mental Omega 制作组无隶属关系。

> EA has not endorsed and does not support this product.

## 本地浏览

在项目目录用 Node.js 18 或更新版本运行以下命令，打开终端显示的网址。无需安装 npm 依赖。

```sh
node scripts/serve.cjs
```

1. 在装有简体中文补丁的 3.3.6 安装目录中，多选 `expandmo97.mix`、`expandmo98.mix`、`expandmo99.mix` 和 `langmd.mix`。
2. 另选同一安装下的 `INI/BattleClient.ini`，点击「读取战役」。
3. 如果需要读取另一份英文安装，展开「单独指定英文来源」，多选那份安装中的 `expandmo97.mix` 和 `langmd.mix`。通常可以省略这一步。

## 本地数据与阅读方式

网页只会读取你点选的文件。游戏文件、文件内容和提取结果都在浏览器内处理，既不会上传，也不会被页面写回游戏目录。刷新或关闭页面后，需要重新选择文件。

浏览器本地存储会记住主题、扫描线开关、隐藏中文和原始视图选项，以及最近阅读的关卡编号和条目位置。重新导入后自动续读，网址中指定的关卡优先。搜索时暂停记录位置，不保存关键词或台词。清除本站数据可重置这些偏好和进度。

页顶的「扫描线」仅控制雷达和文件状态屏的静态纹理，不覆盖台词或目录。

在本关搜索框内按 Enter 跳到下一条匹配，按 Shift + Enter 返回上一条。也可以使用搜索框旁的上下箭头。结果按台词条目计数，同一条里的多个匹配只算一次。

阅读视图会合并相同的中英文本，展开「来源」可查看文本键和来源类型。「查看原始记录（含触发器名称）」会按地图提取顺序展示，并允许搜索内部名称。长关卡的分段规则位于 [`src/mission-stages.js`](src/mission-stages.js)。阶段标题是本站为便于查找编排的，实战中的触发顺序会随玩法变化。缺少原文或译文的记录会标记为待核对。

## 构建并预览公开版

```sh
node scripts/build-pages.cjs
node scripts/serve.cjs dist
```

构建只把列入清单的前端文件复制到 `dist/`，无需在构建机器上安装游戏。Git 忽略本地生成的 `data/` 和 `dist/`。仓库和站点产物只分发工具本身。游戏文件、提取后的 JSON、资料截图及本机路径都应留在公开仓库之外。

如需部署到 GitHub Pages，在准备发布时将 Pages 的来源设为 GitHub Actions。在工作流中运行构建命令，上传 `dist/` 作为 Pages 产物并部署。页面使用相对路径，可在项目仓库的子路径访问。[GitHub Pages 发布来源说明](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## 可选的命令行提取

如要在本机生成 JSON 核对结果，使用 Node.js 22 或更新版本运行同一个提取模块：

```sh
node scripts/extract.cjs "中文版游戏目录" "英文版游戏目录"
```

英文目录参数可以省略。提取会覆盖 `data/` 中对应的 JSON，人工校订请先备份。网页直接从浏览器导入结果显示，命令行生成的 JSON 仅供本地核对。缺失的中英文以 `null` 表示。

## 权利与许可

《命令与征服》、Mental Omega 及其游戏内容的相关权利归各自权利人所有。本项目提供的是本地读取工具，公开发布包不包含游戏文件或提取的台词。请使用自己有权访问的安装文件，并遵守相应使用条款。[Mental Omega 使用条款](https://mentalomega.com/index.php?page=privacy) · [EA 内容政策](https://help.ea.com/en/articles/security-and-rules/ea-content-policy/) · [EA《命令与征服》模组指南](https://www.ea.com/games/command-and-conquer/news/modding-faq)

本工具的原创代码和文档采用 [MIT License](LICENSE)。原游戏、模组、商标和用户在浏览器中导入或本地提取的台词等游戏内容，仍归各自权利人所有。MIT 许可证对这些游戏内容不授予使用或再分发权利。
