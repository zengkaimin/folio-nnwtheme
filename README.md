# Folio

<picture>
  <source media="(max-width: 600px)" srcset="assets/social-preview-mobile.jpg">
  <img src="assets/social-preview.jpg" alt="Folio for NetNewsWire with light, dark, and iPhone article previews">
</picture>

**Read slowly, think deeply, keep what matters.**

**Folio** is a free, open-source [NetNewsWire](https://netnewswire.com/) theme for macOS, iPadOS, and iOS built on Calm (MIT) and redesigned in the warm parchment and ink-blue serif aesthetic of **Kami (紙)**. It pairs distraction-free reading and an adaptive reading map with streaming bilingual translation (`English` / `中文` / `日本語`), automatic system-language UI switching, AI takeaways with paragraph citations, Raindrop.io highlights with a side-by-side notes drawer, and an interactive Knowledge Diagram Studio—all running locally inside NetNewsWire with no backend server.

**Folio** 是一款面向 macOS、iPadOS 与 iOS 的 NetNewsWire 长文精读主题，采用 **Kami · 紙** 暖羊皮纸与墨青色衬线视觉体系，集成了流式双语段落对照翻译、AI 要点速览、Raindrop 划线批注（桌面右侧抽屉 + 卡片内就地编辑）与 Obsidian Pele 知识图解工作台。纯前端本地运行，无需自建后端。[跳转中文使用与配置说明 ↓](#中文安装与配置指引)

[Web Configurator (Recommended)](https://zengkaimin.github.io/folio-nnwtheme/) ·
[Latest release](https://github.com/zengkaimin/folio-nnwtheme/releases/latest) ·
[Report a theme issue](https://github.com/zengkaimin/folio-nnwtheme/issues/new?template=theme_issue.yml) ·
[Contribute](CONTRIBUTING.md)

## Quick Start — Choose Your Path

| If you want… | Recommended path |
| --- | --- |
| **AI translation, AI takeaways, or Raindrop highlights** *(Recommended)* | Open the **[Folio Web Configurator](https://zengkaimin.github.io/folio-nnwtheme/)** to build a pre-configured `Folio.nnwtheme.zip` locally in 10 seconds (zero uploads, works offline, no CSS editing). |
| **Pure Kami reading & reading map only** *(No API key needed)* | Install the default bundle directly via the NetNewsWire Theme Marketplace or the installer URL below. UI language automatically follows your macOS / iOS language. |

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

### Option 1 · Configure & Download Locally (Recommended for AI / Raindrop)

1. Open **[Folio Web Configurator](https://zengkaimin.github.io/folio-nnwtheme/)** in Safari or Chrome.
   - 100% local in-browser ZIP packaging—zero backend, zero tracking. You can disconnect Wi-Fi before pasting keys or save a standalone offline `.html` copy. API keys are **never saved** in browser storage by default.
   - Upgrading later? Drag your old `Folio.nnwtheme.zip` or `stylesheet.css` onto the page to carry over your settings in one click.
2. Pick a provider preset (DeepSeek, OpenAI, OpenRouter, Ollama, or Custom), paste your optional API Key and/or Raindrop Test Token, and click **Download Folio.nnwtheme.zip**.
3. Import into NetNewsWire:
   - **macOS**: Locate the download (Safari usually unzips it into `Folio.nnwtheme` automatically; if you see `Folio.nnwtheme.zip`, double-click it first). Double-click **`Folio.nnwtheme`**, confirm **Install / Overwrite**, then choose **Folio** in *Settings → Appearance → Article Theme*.
   - **iPhone / iPad**: Open the **Files** app → **Downloads** and **tap `Folio.nnwtheme.zip` once** to unzip it into **`Folio.nnwtheme`**. Then open NetNewsWire → *Settings → Articles → Theme* → tap **`+`** → pick the unzipped **`Folio.nnwtheme`** and select **Folio**.

### Option 2 · Install the Default Bundle (Pure Reading)

1. Get [NetNewsWire](https://netnewswire.com/) if you don't have it. It's free.
2. On that device, open the installer URL below and confirm. Updating? Choose Overwrite.
3. Choose **Folio** as your theme (*Settings → Appearance → Article Theme* on Mac; *Settings → Articles → Theme* on iPhone and iPad).

Folio uses its own bundle identifier (`com.zengkaimin.netnewswire.folio`), so it installs cleanly alongside other themes (including upstream Calm) without overwriting them.

#### iPhone and iPad installer URL

GitHub removes non-HTTPS links from rendered Markdown. Copy the full installer URL below, paste it into Safari's address bar, and confirm that you want to open NetNewsWire:

```text
netnewswire://theme/add?url=https%3A%2F%2Fgithub.com%2Fzengkaimin%2Ffolio-nnwtheme%2Freleases%2Flatest%2Fdownload%2FFolio.nnwtheme.zip
```

NetNewsWire then fetches the package itself, so the release asset must be publicly accessible without a GitHub login. Opening the raw zip in Safari or the GitHub app only downloads it; opening the full `netnewswire://` URL invokes NetNewsWire's theme installer.

#### macOS installer command & direct download

```sh
open 'netnewswire://theme/add?url=https%3A%2F%2Fgithub.com%2Fzengkaimin%2Ffolio-nnwtheme%2Freleases%2Flatest%2Fdownload%2FFolio.nnwtheme.zip'
```

Or download [Folio.nnwtheme.zip](https://github.com/zengkaimin/folio-nnwtheme/releases/latest/download/Folio.nnwtheme.zip) (also kept at [Folio.nnwtheme.zip](Folio.nnwtheme.zip)) and open it:

```sh
unzip Folio.nnwtheme.zip
open Folio.nnwtheme
```

In the two weeks after a new release, Folio ends long articles with one faint line and an Update link. To check for releases, Folio fetches `updates.json` from GitHub at most once a week while reading an article of 250+ words and sends nothing about what you read. Turn off JavaScript for articles in NetNewsWire to disable this, or subscribe to the [release feed](https://github.com/zengkaimin/folio-nnwtheme/releases.atom).

## Features & Configuration (English)

### Why settings live in `stylesheet.css` (and how to save them permanently)

NetNewsWire loads every article in an isolated, non-persistent WebKit context, so changes applied inside an article's Settings panel only last for that article view. To persist your settings across articles and restarts:

- **Easiest**: Use the **[Folio Web Configurator](https://zengkaimin.github.io/folio-nnwtheme/)** (Option 1 above) to download a pre-configured `Folio.nnwtheme.zip`.
- **Manual (Mac)**: Open NetNewsWire *Settings → Appearance → Open Themes Folder*, edit `Folio.nnwtheme/stylesheet.css`, and replace the top config block (or click **Copy Config** inside an article's Settings panel and paste it there):

```css
/* ==== Folio 双语翻译配置：开始 ==== */
:root {
	--calm-translate-endpoint: "https://api.openai.com/v1";
	--calm-translate-key: "sk-...";
	--calm-translate-model: "gpt-4o-mini";
	--calm-translate-target: "English";
	--calm-raindrop-token: "";
	--calm-diagram-style: "";
	--calm-ui-lang: "";
}
/* ==== Folio 双语翻译配置：结束 ==== */
```

- `--calm-ui-lang`: Leave empty (`""`) to automatically follow your system language (`en` on English systems, `zh` on Chinese systems), or explicitly lock to `"en"` or `"zh"`.
- `--calm-translate-target`: Any language (`English`, `简体中文`, `日本語`, etc.). One-tap presets live inside the Settings panel.
- `--calm-raindrop-token`: Get a Test Token in [Raindrop Settings → Integrations](https://app.raindrop.io/settings/integrations) → **Create new app** → **Create test token**. Leave empty to disable highlighting.
- `--calm-diagram-style`: `"concise"` (Structure, default), `"causal"`, `"action"`, `"compare"`, or a custom instruction.

Common OpenAI-compatible endpoints:

| Provider | Endpoint | Example model |
| --- | --- | --- |
| OpenAI | `https://api.openai.com/v1` | `gpt-4o-mini` |
| DeepSeek | `https://api.deepseek.com` | `deepseek-chat` |
| OpenRouter | `https://openrouter.ai/api/v1` | `openai/gpt-4o-mini` |
| Local Ollama | `http://localhost:11434/v1` *(start with `OLLAMA_ORIGINS=*` if blocked)* | `qwen2.5:7b` |

### Highlights Drawer, Knowledge Diagram Studio & Shortcuts

- **Side-by-side Highlights Drawer (Mac) & Bottom Sheet (iOS)**: Clicking the highlight count badge (or pressing `Shift + E`) slides in a non-modal right-side drawer on desktop while gently shifting the article left so no text is covered. Click any quote to jump without closing the drawer, recolor with 4 ink dots, edit notes inline (`⌘/Ctrl + Enter` to save, `Esc` to cancel), or delete with 5-second undo.
- **Knowledge Diagram Studio**: Click **AI Diagram** in the drawer, **Diagram** in the AI Takeaways card, or press `Shift + M` to render interactive [Obsidian Pele](https://pele.run/api) SVG diagrams (`1 / 2 / 3 / 4` switches lenses on Mac), click any node to drill deeper, jump back to cited `[1]` paragraphs, and copy a complete Obsidian Markdown note.
- **Desktop Shortcuts**: `Shift + T` translate · `Shift + O` translation-only mode (tap any translated paragraph to peek at the original) · `Shift + S` AI summary · `Shift + H` load Raindrop highlights · `Shift + E` toggle highlights drawer · `Shift + M` open Knowledge Diagram Studio · when text is selected, `1–4` highlight in 4 colors, `N` add note, `Backspace` delete.
- **Privacy**: Nothing is sent to any LLM or Raindrop until you explicitly click Translate, Summary, Diagram, or Highlight. Never share a theme bundle containing your personal API keys.

---

## 中文安装与配置指引

### 1. 怎么安装最省心？

- **需要 AI 双语翻译、速览或 Raindrop 高亮（推荐）**：直接打开 **[Folio 在线配置器](https://zengkaimin.github.io/folio-nnwtheme/)**（右上角可切中文）：
  1. 点选服务商预设（DeepSeek / OpenAI / OpenRouter / Ollama）填入 API Key，按需填 Raindrop Test Token 与语言偏好；
  2. 点击 **下载 Folio.nnwtheme.zip**（100% 浏览器本地内存打包，零上传零统计，可先断网或保存单文件离线 `.html` 使用；密钥默认不存浏览器缓存；版本升级时把旧包拖进网页即可 1 秒继承配置）；
  3. **导入 NetNewsWire**：
     - **Mac**：找到刚下载的文件（Safari 通常会自动解压成 `Folio.nnwtheme`；若看到 `Folio.nnwtheme.zip` 请先双击解压），再双击 **`Folio.nnwtheme`** 点「安装 / 覆盖」，随后在 *设置 → 外观 → 文章主题* 选中 **Folio**。
     - **iPhone / iPad**：打开系统「**文件**」App → 下载项 → **轻点一下 `Folio.nnwtheme.zip` 解压出 `Folio.nnwtheme`** → 打开 NetNewsWire → *设置 → 文章 → 主题* → 点右上角 **`+`** → 选中刚解压的 **`Folio.nnwtheme`** 并启用。
- **只需要 Kami 暖纸排版与章节阅读导航（纯阅读）**：直接通过 NetNewsWire Theme Marketplace 或上方 `netnewswire://` 链接一键安装默认包；界面默认跟随系统语言（中文设备开箱即简体中文）。

### 2. 手动修改配置（可选）

如果偏好手动编辑，在 Mac 的 NetNewsWire *设置 → 外观 → Open Themes Folder* 里打开 `Folio.nnwtheme/stylesheet.css`，替换顶层 `/* ==== Folio 双语翻译配置：开始 ==== */` 到 `结束` 的配置段即可（也可在文章内点设置 → 填好后点 **复制配置** 粘贴覆盖）。注意：通过更新链接覆盖主题会重置 `stylesheet.css`，升级时推荐用在线配置器拖入旧包一键生成新版。

### 3. 核心交互与快捷键

- **双语翻译与速览**：支持中/日/英一键切换（原文已是目标语言时自动隐藏翻译按钮）、仅看译文模式（点任意译文原地展开原文核对）、中长文 AI 要点速览（带 `[1]` 段落跳转角标）。
- **高亮与右侧笔记抽屉**：填入 [Raindrop Test Token](https://app.raindrop.io/settings/integrations) 后可四色划选高亮、写页边批注并同步 Raindrop；桌面宽屏点高亮徽标或按 `Shift + E` 从右侧滑出无遮罩抽屉（正文自动左移不遮挡文字），支持卡片内直接换色、改备注、删除与 5 秒撤销，文末也提供极轻量收口入口。
- **知识图解 Studio**：基于 [Obsidian Pele](https://pele.run/api) 渲染 SVG 图谱，支持「我的高亮 / 全文」与 `结构 / 因果 / 行动 / 对比`（桌面端 `1–4` 快切），点击节点流式深挖、点击 `[1]` 回原文并一键返回、一键复制 Obsidian Markdown 笔记。
- **桌面端快捷键**：`Shift + T` 翻译 · `Shift + O` 仅看译文 · `Shift + S` 速览 · `Shift + H` 载入高亮 · `Shift + E` 开关高亮抽屉 · `Shift + M` 知识图解；划选文字后 `1–4` 四色高亮、`N` 批注、`Backspace` 删除。

---

## Compatibility & Development

Folio follows NetNewsWire's documented [theme bundle format](https://github.com/Ranchero-Software/NetNewsWire/blob/main/Technotes/Themes.md) (`Info.plist`, `stylesheet.css`, `template.html`, `template7.3.html`). Automated checks run on macOS and Ubuntu WebKit covering typography, adaptive reading rail, Split View, bilingual UI/translation, Raindrop highlights drawer, Knowledge Diagram Studio, and the local web configurator.

```sh
scripts/validate.sh
npm run test:browser
ditto -c -k --norsrc --keepParent Folio.nnwtheme Folio.nnwtheme.zip
```

Preview locally with `preview/index.html` or build the configurator with `npm run build:configurator`.

## Support & Feedback

- **Issues & Feature Requests**: [Open a GitHub Issue](https://github.com/zengkaimin/folio-nnwtheme/issues/new?template=theme_issue.yml) or email `zengkaimin1991@gmail.com`.
- If a bug also appears in NetNewsWire's built-in themes, report it to [NetNewsWire](https://github.com/Ranchero-Software/NetNewsWire/issues/new/choose).
- Pull requests are welcome—see [CONTRIBUTING.md](CONTRIBUTING.md).

## Credits & License

- **Folio** is maintained by [zengkaimin](https://github.com/zengkaimin/folio-nnwtheme).
- Built upon **Calm** by [Raisul Chowdhury](https://raisul.xyz) (MIT License).
- Visual language inspired by **Kami (紙)** warm parchment & ink-blue editorial typography, with highlight accents grounded in [Flexoki](https://stephango.com/flexoki) by Steph Ango (MIT License).
- Knowledge Diagram rendering powered on demand by [Obsidian Pele](https://pele.run/api).

Folio is not affiliated with NetNewsWire or Ranchero Software. Licensed under MIT—see [LICENSE](LICENSE), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), and [SECURITY.md](SECURITY.md).
