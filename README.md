# Folio

<picture>
  <source media="(max-width: 600px)" srcset="assets/social-preview-mobile.jpg">
  <img src="assets/social-preview.jpg" alt="Folio for NetNewsWire with light, dark, and iPhone article previews">
</picture>

**Read slowly, think deeply, keep what matters.**

**Folio** 是一款面向 macOS、iPadOS 与 iOS 的 [NetNewsWire](https://netnewswire.com/) 长文精读与研读主题，基于 Raisul Chowdhury 的开源主题 Calm（MIT 许可），采用 **Kami · 紙**（暖羊皮纸 `#f5f4ed` × 象牙纸面 `#faf9f5` × 墨青色 `#1B365D` × 暖炭黑暗色 `#141413` × 衬线排版）视觉体系全面重构，并将阅读、双语对照翻译、AI 速览、Raindrop 划线批注与知识图解研读融为一体——全部在本地文章页内完成，无需任何自建后端。

Folio is a free, open-source NetNewsWire theme for long-form reading and study on Mac, iPad, and iPhone. Built on the adaptive reading map of Calm and redesigned in warm parchment paper and ink-blue serif typography, it pairs distraction-free reading with streaming bilingual translation (`中文` / `日本語` / `English`), full Chinese & English UI switching, AI takeaways with paragraph citations, Raindrop.io highlights and margin notes, and an interactive Knowledge Diagram Studio.

[Configure & Download](https://zengkaimin.github.io/folio-nnwtheme/) ·
[Latest release](https://github.com/zengkaimin/folio-nnwtheme/releases/latest) ·
[Report a theme issue](https://github.com/zengkaimin/folio-nnwtheme/issues/new?template=theme_issue.yml) ·
[Contribute](CONTRIBUTING.md)

## What makes Folio different

- **Kami · 紙 editorial surface**: warm parchment paper (`#f5f4ed`), ivory reading cards (`#faf9f5`), a single restrained ink-blue accent (`#1B365D`), and warm olive-charcoal dark mode (`#141413`) with gentle image softening. Typography follows a lightweight system serif stack (`TsangerJinKai02` / `Charter` / `Source Han Serif SC` / `Songti SC` / `YuMincho`) with `lining-nums tabular-nums` and traditional CJK emphasis dots (`<em>`).
- **Adaptive reading map**: structured long reads generate a deduplicated, hierarchy-aware heading map (up to eight body markers); simpler long articles receive five quiet depth markers. Click, tap, or scrub the rail on Mac and iPad; on iPhone, Split View, and short landscape layouts, the map disappears completely.
- **Streaming bilingual translation & bilingual UI**: translate articles paragraph by paragraph directly from any OpenAI-compatible `chat/completions` endpoint, toggle translation-only focus mode (tap any translated paragraph to peek at the original), switch between `中文` / `日本語` / `English` targets in one tap, and set the entire interface to Chinese, English, or system language (`--calm-ui-lang`).
- **AI takeaways & Knowledge Diagram Studio**: generate 3–5 bullet takeaways with clickable `[1]` source-paragraph citations, or open the interactive Obsidian Pele Knowledge Diagram Studio (`结构 / 因果 / 行动 / 对比`, `1–4` shortcuts on Mac) to click nodes for deep dives and export complete Markdown notes to Obsidian.
- **Raindrop.io highlights & margin notes**: four-color highlights synced to Raindrop.io, margin notes on wide screens, a scroll-edge highlight map, touch-friendly near-selection controls on iPhone/iPad, and an overview sheet with Markdown export.
- **Quiet secondary chrome**: source identity stays visible, conditional reading time (English + CJK hybrid speed) appears only for articles estimated at four minutes or longer, and there is no persistent progress bar or statistics footer.

## Screenshots

| Desktop light (Bilingual + Raindrop notes) | Desktop dark (English UI + AI Takeaways) |
| --- | --- |
| <img src="assets/screenshots/folio-light.png" alt="Folio light theme in Kami warm parchment showing bilingual translation, Raindrop highlights, margin notes, and quiet reading rail" width="520"> | <img src="assets/screenshots/folio-dark.png" alt="Folio dark theme in warm olive-charcoal showing English UI and streaming AI takeaways" width="520"> |

| Knowledge Diagram Studio | iPad |
| --- | --- |
| <img src="assets/screenshots/folio-studio.png" alt="Folio Knowledge Diagram Studio split pane with Pele SVG diagram on parchment and cited insights" width="520"> | <img src="assets/screenshots/folio-ipad-light.png" alt="Folio on iPad with bilingual translation, AI takeaways, and touch-friendly reading rail" width="400"> |

| iPhone light | iPhone dark |
| --- | --- |
| <img src="assets/screenshots/folio-ios-light.png" alt="Folio rail-free iPhone layout in light mode with inline bilingual controls" width="195"> | <img src="assets/screenshots/folio-ios-dark.png" alt="Folio rail-free iPhone layout in dark mode" width="195"> |

## Install

1. Get [NetNewsWire](https://netnewswire.com/) if you don't have it. It's free.
2. On that device, open the installer URL below and confirm. Updating? Choose Overwrite.
3. Choose **Folio** as your theme. On a Mac, it's in Settings → Appearance → Article Theme. On iPhone and iPad, it's in Settings → Articles → Theme.

Folio uses its own bundle identifier (`com.zengkaimin.netnewswire.folio`), so it installs cleanly alongside other themes (including upstream Calm) without overwriting them.

In the two weeks after a new release, Folio ends long articles with one faint line and an Update link. To know about a release, Folio asks GitHub for its latest version at most once a week, only while you read an article of 250 words or more, and sends nothing about what you read. To turn this off, turn off JavaScript for articles in NetNewsWire's settings. You can also subscribe to the [release feed](https://github.com/zengkaimin/folio-nnwtheme/releases.atom) in NetNewsWire.

### iPhone and iPad

GitHub removes non-HTTPS links from rendered Markdown. Copy the full installer URL below, paste it into Safari's address bar, and confirm that you want to open NetNewsWire:

```text
netnewswire://theme/add?url=https%3A%2F%2Fgithub.com%2Fzengkaimin%2Ffolio-nnwtheme%2Freleases%2Flatest%2Fdownload%2FFolio.nnwtheme.zip
```

NetNewsWire then fetches the package itself, so the release asset must be publicly accessible without a GitHub login. Opening the raw zip in Safari or the GitHub app only downloads it; opening the full `netnewswire://` URL invokes NetNewsWire's theme installer.

### macOS

Paste the same installer URL into Safari, run it from Terminal with `open`, or download the latest package and open the bundle manually:

```sh
open 'netnewswire://theme/add?url=https%3A%2F%2Fgithub.com%2Fzengkaimin%2Ffolio-nnwtheme%2Freleases%2Flatest%2Fdownload%2FFolio.nnwtheme.zip'
```

[Folio.nnwtheme.zip](https://github.com/zengkaimin/folio-nnwtheme/releases/latest/download/Folio.nnwtheme.zip)

```sh
unzip Folio.nnwtheme.zip
open Folio.nnwtheme
```

The repository also keeps the current package at [Folio.nnwtheme.zip](Folio.nnwtheme.zip). NetNewsWire documents the bundle format and installer URL in its [theme technote](https://github.com/Ranchero-Software/NetNewsWire/blob/main/Technotes/Themes.md).

## 双语对照翻译与界面语言 / Bilingual Reading & UI Language

翻译完全在 NetNewsWire 的文章页面里完成：主题脚本直接调用你配置的 OpenAI 兼容 `chat/completions` 接口，用流式响应把译文逐字写到每段原文下方，不经过任何中转服务。

宽窗口里右上角有一个统一的线框图标小胶囊：**双语对照**（`文/A` 图标）负责开始、停止、显示和隐藏译文，**仅看译文**（专注框图标）与 **AI 速览**（星芒要点图标）按需出现，荧光笔图标按需载入高亮，滑杆图标打开 **翻译设置**，滚动时一直可用。窄窗口和手机上标题直接顶格显示：操作图标无外框排在元信息行旁（元信息较长时自动换行至左对齐独立操作行），极低频的 **翻译与高亮设置** 放在文章底部（点开后以居中弹层显示；未配置时直接点翻译图标也会弹出设置）。

### 长期保存设置（推荐：可视化配置器，无需手动改文件）

NetNewsWire 的文章页不长期保留网页存储（每篇文章以自己的网址打开，换网站或重启后清空），所以在文章内 **翻译设置** 里填的内容只在本次浏览有效。要一次配置、换文章和重启都不丢，有两种方式：

#### 方式 A · 可视化在线配置器（推荐，支持 Mac / iPhone / iPad，100% 本地打包）

打开 **[Folio 主题配置器](https://zengkaimin.github.io/folio-nnwtheme/)**：

1. 点选服务商预设（DeepSeek / OpenAI / OpenRouter / Ollama）并填入 API Key，按需填 Raindrop Token、选择界面语言和翻译目标语言；
2. 点击 **下载 Folio.nnwtheme.zip**，浏览器在本地内存直接生成配置好的安装包（Mac 双击导入，iPhone / iPad 保存到「文件」后在 NetNewsWire 设置 → 主题 → `+` 直接导入，**无需 Mac 中转**）；
3. **隐私保障**：纯静态零后端、零追踪，最新主题文件已内嵌在网页内——你可以先**断网**再填 Key 生成，或保存单文件离线 `.html` 到本机使用；API Key 与 Raindrop Token 默认绝不写入浏览器缓存。以后版本升级时，把旧版 `Folio.nnwtheme.zip` 或 `stylesheet.css` 拖进页面即可一秒继承配置。

#### 方式 B · 手动编辑 `stylesheet.css` 开头的配置段

也可以直接修改主题包里的 `Folio.nnwtheme/stylesheet.css` 顶层配置段：

```css
/* ==== Folio 双语翻译配置：开始 ==== */
/* （说明文字略） */
:root {
	--calm-translate-endpoint: "https://api.deepseek.com";
	--calm-translate-key: "sk-...";
	--calm-translate-model: "deepseek-chat";
	--calm-translate-target: "简体中文";
	--calm-raindrop-token: "";
	--calm-diagram-style: "";
	--calm-ui-lang: "";
}
/* ==== Folio 双语翻译配置：结束 ==== */
```

留空的项使用默认值（接口 `https://api.openai.com/v1`、模型 `gpt-4o-mini`、目标语言 `简体中文` / 英文界面下为 `English`、界面语言 `zh`）。

- `--calm-ui-lang`：界面语言，可选 `zh`（简体中文，默认）、`en`（English）或 `auto`（跟随系统语言）。在设置面板下拉切换即可实时预览，应用后即时切换全站提示、按钮、弹窗与灯箱文案。
- `--calm-translate-target`：目标语言，设置面板内置 `[中文 | 日本語 | English]` 一键分段按钮，也支持在输入框填写任意语言。日语译文与速览自动标记 `lang="ja"` 并启用 Kami 日文明朝字体栈。

最省事的配置方式：

1. 打开任意一篇文章，点右上角的滑杆图标打开 **翻译设置**，填好接口地址、API Key、界面语言与目标语言，点刷新按钮选模型，再点 **复制配置**。
2. **Mac**：打开 NetNewsWire 设置 → Appearance → **Open Themes Folder**，用文本编辑器打开 `Folio.nnwtheme/stylesheet.css`，选中从“开始”到“结束”的整段，粘贴替换后保存。重新打开文章即可生效，换文章、重启都不会丢。
3. **iPhone / iPad**：已安装主题的文件无法直接编辑，可在 Mac 上把改好的 `Folio.nnwtheme` 文件夹放进 iCloud 云盘，再在 iPhone 的 NetNewsWire 设置 → 文章 → 主题 → `+` 里选择导入。

注意：

- API Key 以明文保存在 `stylesheet.css` 里，不要分享填了 Key 的主题。
- 通过安装链接覆盖更新主题会重置该文件；更新后重新粘贴配置段即可。
- 剪贴板不可用时（例如 http 文章页），面板会自动展开已全选的只读文本框供手动复制。

### 使用与快捷键

1. 点 **双语对照** 开始翻译（原文已属当前目标语言时自动隐藏翻译按钮，例如纯中文文章设中文目标、纯日文文章设日语目标或纯英文文章设英文目标）。翻译请求携带文章标题保持术语一致；标题、段落、小标题、列表、引用与图注都会翻译，代码块、表格与已是目标语言的段落自动跳过。
2. 翻译中点按钮或提示条可停止，中途停止可继续补翻；全部完成后可一键切换显示/隐藏译文或进入 **仅看译文** 速读模式（点击任意译文段原地展开对应原文核对，再点收起）。中长文旁侧提供 **AI 速览**，流式生成带 `[1]` 段落溯源角标的 3–5 条要点，点击角标直接滚回对应原文段并闪亮定位，也可一键点击 **结构图** 打开全篇知识图解。
3. **桌面端快捷键**：`Shift + T` 开关翻译、`Shift + O` 切换仅看译文、`Shift + S` 生成/收起速览、`Shift + H` 载入高亮、`Shift + E` 打开高亮清单、`Shift + M` 打开知识图解 Studio（图解内按 `1 / 2 / 3 / 4` 快速切换 `结构 / 因果 / 行动 / 对比` 视角）；划选文字后可直接按 `1–4` 四色高亮、`N` 写批注、`Backspace` 删除当前高亮。
4. **阅读增强**：中英混合阅读时长估算、中文宽松行高与传统字下着重号；长代码块 / Prompt 一键复制；正文大图灯箱（支持多图左右切换、滑动、2× 缩放与暗色模式「浅纸底」衬底切换）。

常见接口写法：

| 服务 | 接口地址 | 模型示例 |
| --- | --- | --- |
| OpenAI | `https://api.openai.com/v1` | `gpt-4o-mini` |
| DeepSeek | `https://api.deepseek.com` | `deepseek-chat` |
| 本机 Ollama | `http://localhost:11434/v1`（提示无法连接时，用 `OLLAMA_ORIGINS=*` 重启 Ollama） | `qwen2.5:7b` |

隐私说明：仅在主动点击翻译、速览或图解时，文章内容才会发送到你配置的接口；不点就不会发送任何内容。译文不持久化缓存。

## 高亮、批注与知识图解（Raindrop.io + Obsidian Pele）

在正文里划选文字，选区旁会出现四色高亮与批注浮条（黄、绿、蓝、红，低饱和墨色；`⌘/Ctrl + Enter` 保存批注，`Esc` 取消）。触屏划选时浮条以近选区安全偏移避开 iOS 系统菜单与蓝色手柄，写批注自动弹出避开键盘的编辑面板；删除高亮后 5 秒内支持一键撤销。

高亮保存在你的 [Raindrop.io](https://raindrop.io) 账号里：

- 首次高亮自动收藏到 Raindrop 的 **未分类** 并加标签 `NetNewsWire`；已收藏文章直接追加。
- 点击工具条里的荧光笔图标按需载入历史高亮。
- 宽窗口右侧自动展示页边批注与滚动条旁彩色定位条；窄窗口与手机以悬浮/点按卡片查看批注。
- 已有高亮时工具条显示数量徽标，点开可总览高亮、跳转定位、一键 **导出 Markdown**，或点 **AI 知识图解** 进入 Studio：
  - 按需调用 [Obsidian Pele](https://pele.run/api) 渲染 SVG 图谱，支持 **我的高亮 / 全文** 与 **结构 / 因果 / 行动 / 对比** 分段切换，各标签页独立保留已生成的图谱、选中节点、深挖对话与滚动位置。
  - Mac 宽屏采用左图右研读双栏，手机与窄窗自动收拢为单列垂直阅读流。
  - 点击图谱中的任意节点可结合原文流式深挖概念与边界；点击 `[1]` 溯源角标跳回原文并支持一键回到图解；点顶栏 **复制笔记** 一键归档含 Mermaid 源码与问答的 Obsidian Markdown。

开启方法：在 Raindrop 网页版打开 Settings → Integrations → **Create new app** → **Create test token**，填入配置段的 `--calm-raindrop-token` 即可（留空则不开启高亮功能）。

## Compatibility

Folio follows NetNewsWire's documented theme bundle format and uses only the HTML, CSS, and JavaScript supported by that reader surface. Automated checks cover the package on macOS and exercise typography, adaptive navigation, media reflow, Split View, bilingual UI/translation, Raindrop highlights, and Knowledge Diagram Studio in WebKit.

When reporting an issue, include your device, OS version, NetNewsWire version, Folio version, window mode, text size, and a screenshot.

## Development

The source theme lives in `Folio.nnwtheme/` and must contain exactly:

```text
Folio.nnwtheme/
  Info.plist
  stylesheet.css
  template.html
  template7.3.html
```

NetNewsWire 7.3 and later load `template7.3.html`, which adds primary media above the body and enclosures below it. Keep `template.html`, `template7.3.html`, and `preview/index.html` scripts synchronized; the validator enforces this.

Validate changes:

```sh
scripts/validate.sh
npm run test:browser
```

Build an installable zip:

```sh
ditto -c -k --norsrc --keepParent Folio.nnwtheme Folio.nnwtheme.zip
```

Preview locally with `preview/index.html` (loads `Folio.nnwtheme/stylesheet.css`).

## Support

Use the [issue form](https://github.com/zengkaimin/folio-nnwtheme/issues/new?template=theme_issue.yml) for theme-specific rendering or interaction problems. If the same problem appears in NetNewsWire's built-in themes, report it to the [NetNewsWire project](https://github.com/Ranchero-Software/NetNewsWire/issues/new/choose).

Pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for design constraints, test matrix, and packaging rules.

## Credits

- **Folio** is maintained by [zengkaimin](https://github.com/zengkaimin/folio-nnwtheme).
- Built upon **Calm** by [Raisul Chowdhury](https://raisul.xyz) (MIT License).
- Visual language inspired by **Kami (紙)** warm parchment & ink-blue editorial typography, with highlight accents grounded in [Flexoki](https://stephango.com/flexoki) by Steph Ango (MIT License).
- Knowledge Diagram rendering powered on demand by [Obsidian Pele](https://pele.run/api).

Folio is not affiliated with NetNewsWire or Ranchero Software.

## License

MIT. See [LICENSE](LICENSE). Community participation is covered by the [Code of Conduct](CODE_OF_CONDUCT.md), and security reports should follow [SECURITY.md](SECURITY.md).
