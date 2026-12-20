<p align="center">
  <a href="https://12fireworks.github.io/Lumora/"><img src="docs/lumora.jpg" width="100%" alt="Lumora · 浮光图鉴，点开体验 AI 角色拆包。Claude、ChatGPT 和 Gemini 的三款卡包悬在夜湖上"></a>
</p>

<p align="center"><strong>把你常聊的 AI 做成闪卡，你最想抽到谁？</strong></p>
<p align="center">12 位角色　·　24 张收藏卡　·　每包 1 张特殊卡</p>

<p align="center">
  <a href="https://12fireworks.github.io/Lumora/"><strong>在线拆包</strong></a> ·
  <a href="https://github.com/12fireworks/Lumora/releases/latest/download/Lumora.html">下载离线版</a> ·
  <a href="https://github.com/12fireworks/Lumora/releases/latest/download/Lumora-Gallery.html">全卡预览</a> ·
  <a href="README.en.md">English</a>
</p>

<p align="center">
  <a href="https://12fireworks.github.io/Lumora/"><img src="docs/open.webp" width="680" alt="拆包实录，切换卡包，沿封条撕开，翻出千问的特殊卡，转动卡片并查看图鉴"></a>
</p>

## 从哪张开始翻？

点中间的卡包，沿封条横向划开。五张牌里，想先翻哪张就翻哪张。每个位置抽中特殊卡的机会都是 **1/5**。点开一张已翻过的卡，左右拖动可以转一整圈，轻点就能看背面。

**试试找齐两张豆包。** 普通卡「灯火游园」里，她捧着一盏星灯。到了特殊卡「掌中烟火」，那颗星在她手里绽开了。把特殊卡翻过去，卡片周围的星轨还在转。

![落日序曲卡包、豆包的第 10 号普通卡和第 22 号特殊卡，以及赤金凤凰卡背](docs/doubao.jpg)

[普通卡](docs/cast.jpg) · [特殊卡](docs/special.jpg) · [手机界面](docs/mobile.jpg) · [桌面界面](docs/packs.jpg)

## 卡背记得你拆的是哪一包

同一包的五张卡背完全相同。转动卡片，翡翠弯月上的白花、星环里的紫晶和金色凤凰会在远景上投下移动的影子。

![三款立体卡背，从左到右是月光花园、星海漫游和落日序曲](docs/backs.jpg)

| 卡包 | 更容易遇到的角色 |
| --- | --- |
| 月光花园 | ChatGPT、文心一言、元宝、GLM |
| 星海漫游 | Gemini、DeepSeek、Kimi、千问 |
| 落日序曲 | Claude、豆包、Grok、MiniMax |

每包有 5 位不同角色，至少 3 位来自所选系列。**只开一种卡包也能集齐 24 张。** 比如第一次从「星海漫游」抽到普通版豆包，她在图鉴里就会一直带着星环卡背。特殊版单独记录，重复抽到也不会覆盖。

## 留一份在电脑上

- **想拆包**　下载 [Lumora.html](https://github.com/12fireworks/Lumora/releases/latest/download/Lumora.html)，用浏览器直接打开。插画和音效都在文件里，无需联网、注册或配置 API 密钥。
- **想看全套**　下载 [Lumora-Gallery.html](https://github.com/12fireworks/Lumora/releases/latest/download/Lumora-Gallery.html)，可直接翻看全部 24 张卡，不读写正式图鉴。
- **想改源码**　[下载源码 ZIP](https://github.com/12fireworks/Lumora/archive/refs/heads/main.zip) 并完整解压，打开 `index.html`。不需要安装依赖或构建。

图鉴只保存在当前浏览器，网页版和离线版的进度各自独立。清除网站数据会丢失收藏。旧版收藏缺少卡包记录时，沿用角色所属系列的卡背。

<details>
<summary><strong>操作与显示选项</strong></summary>

- 选包时可以左右滑动、点击两侧卡包或按方向键。撕了一半可以接着撕，也可以点「一键拆开」。
- 赏卡时用方向键调角度，`Home` 回到正面，`Esc` 关闭。图鉴里的左右箭头可切换同一版本已收录的卡。
- 立体卡片默认使用 WebGL 2。浏览器不支持时，包装改用 Canvas 2D，赏卡改用 CSS 3D。开启系统的「减少动态效果」后，仍可手动翻面和旋转。

</details>

## 拆开源码

| 文件 | 内容 |
| --- | --- |
| [collection.js](collection.js) | 角色、两版题名、卡片短句和抽取规则 |
| [shelf.js](shelf.js) · [foil.js](foil.js) | 选包、撕封、铝箔网格和粒子 |
| [app.js](app.js) · [sound.js](sound.js) | 拆包、翻牌、图鉴和本地合成音效 |
| [card.js](card.js) · [viewer.js](viewer.js) | 薄卡几何、文字和金边、反光、前后景视差和旋转交互 |
| [motion.js](motion.js) | 每张特殊卡的动效、光源位置和人物面部保护范围 |
| [style.css](style.css) · [cards.css](cards.css) | 布局、小卡、图鉴和 CSS 3D 兼容显示 |
| [art/](art/) · [docs/](docs/) | 浏览器使用的素材和项目展示图 |

<details>
<summary><strong>替换人物、卡背和头像</strong></summary>

在仓库根目录使用 Python 3 运行 `python art/layers.py unpack`。脚本将图层导出到 `art/images/`，跳过已有文件。

- 每个角色有三张 2∶3 的 WebP 图片。`plate` 是场景，`normal` 与 `special` 是带透明背景的两版人物。
- 卡背位于 `art/images/backs/`，文件名前缀 `garden`、`cosmos`、`dusk` 依次对应三个卡包。`-scene.webp` 是 2∶3 的远景，`-crest.webp` 是透明底的正方形徽饰。三款卡背共用 [金色边框](art/edge.svg)。

修改图层或边框后运行 `python art/layers.py pack`，刷新网页即可查看。脚本会将角色写入 `art/layers/`，将卡背和边框写入 `art/chart.js`。

图鉴头像来自 `art/faces.webp`。这张缩略图按 `collection.js` 中的角色顺序从左至右横排，每格为 144 × 144 像素。替换人物时请一并更新对应头像。横竖屏的湖景分别位于 `art/lake.webp` 和 `art/lake-portrait.webp`。

</details>

<details>
<summary><strong>本地调试与静态部署</strong></summary>

在项目根目录运行下面的命令，再打开 [本地预览](http://127.0.0.1:8000/)。

```sh
python -m http.server 8000 --bind 127.0.0.1
```

部署时保留目录结构，将根目录作为静态网站发布。使用 GitHub Pages 时，可从 `main` 分支的根目录发布。默认项目网址下，页面右上角的说明面板会自动链接到对应源码仓库。

</details>

---

**想和 AI 搭子合影？** [Kacha · 复古拍立得](https://github.com/12fireworks/Kacha) 可以把你和喜欢的搭子印在同一张相纸上。照片只在本机处理。[去拍一张](https://12fireworks.github.io/Kacha/)

**创作 · 焱为光12.fireworks** · [MIT 许可](LICENSE) · [反馈问题](https://github.com/12fireworks/Lumora/issues)

角色是以 AI 产品为灵感的非官方拟人创作。人物、包装、卡背和夜湖插画由 AI 生成，与相关品牌无官方合作或隶属关系。复用时请保留许可声明。
