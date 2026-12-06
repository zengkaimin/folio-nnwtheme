# Folio

<picture>
  <source media="(max-width: 600px)" srcset="assets/social-preview-mobile.jpg">
  <img src="assets/social-preview.jpg" alt="Folio for NetNewsWire with light, dark, and iPhone article previews">
</picture>

**Read slowly, think deeply, keep what matters.**

**Folio** is a free, open-source [NetNewsWire](https://netnewswire.com/) theme for macOS, iPadOS, and iOS built on Calm (MIT) and redesigned in the warm parchment and ink-blue serif aesthetic of **Kami (紙)**. It pairs distraction-free reading and an adaptive reading map with streaming bilingual translation (`English` / `中文` / `日本語`), automatic system-language UI switching, AI takeaways with paragraph citations, Raindrop.io highlights with a side-by-side notes drawer, and an interactive Knowledge Diagram Studio—all running locally inside NetNewsWire with no backend server.

**Folio** 是一款面向 macOS、iPadOS 与 iOS 的 NetNewsWire 长文精读主题（Kami 暖羊皮纸美学 + 流式双语翻译 + AI 速览 + Raindrop 右侧笔记抽屉 + 知识图解工作台），纯前端本地运行。[跳转中文安装说明 ↓](#中文安装说明)

**[Install & Configure Folio →](https://zengkaimin.github.io/folio-nnwtheme/)** ·
[Latest release](https://github.com/zengkaimin/folio-nnwtheme/releases/latest) ·
[Report an issue](https://github.com/zengkaimin/folio-nnwtheme/issues/new?template=theme_issue.yml) ·
[Contribute](CONTRIBUTING.md)

## Install

Open the **[Folio Install & Setup Hub](https://zengkaimin.github.io/folio-nnwtheme/)** *(English / 中文 · 100% local · works offline)*:

1. **Just want the theme?** Click **Install in NetNewsWire** at the top of the page — opens NetNewsWire directly on **Mac, iPhone, and iPad** in 1 tap (no zip download or unzipping). UI language automatically matches your OS.
2. **Want AI translation or Raindrop highlights?** Paste your optional API Key / Raindrop Test Token on the same page:
   - **Mac (fastest)**: Click **Mac: Copy 1-Line Apply Command** and paste into Terminal to write settings directly into your installed Folio—no re-downloading or unzipping.
   - **Mac / iPhone / iPad (no Terminal)**: Click **Download `Folio.nnwtheme.zip`** (packaged 100% locally in browser memory, zero uploads, keys never saved by default) and follow the 2-step on-screen prompt.
3. Choose **Folio** in NetNewsWire (*Settings → Appearance → Article Theme* on Mac; *Settings → Articles → Theme* on iPhone & iPad).

> Folio uses its own bundle identifier (`com.zengkaimin.netnewswire.folio`), so it installs cleanly alongside other themes (including upstream Calm). **Upgrading later without losing keys?** On Mac click **Mac: Lossless Upgrade (Keep Keys)**; on iPhone/iPad/Mac click **Copy Config** inside Folio Settings and tap **Paste Config** (or drop your old zip) on the setup page.

<details>
<summary>Manual install &amp; CSS editing (without the Install Hub)</summary>

#### Direct installer URL (Mac, iPhone & iPad)

GitHub removes non-HTTPS links from rendered Markdown. Copy the full installer URL below, paste it into Safari's address bar, and confirm that you want to open NetNewsWire (updating? choose **Overwrite**):

```text
netnewswire://theme/add?url=https%3A%2F%2Fgithub.com%2Fzengkaimin%2Ffolio-nnwtheme%2Freleases%2Flatest%2Fdownload%2FFolio.nnwtheme.zip
```

NetNewsWire then fetches the package itself, so the release asset must be publicly accessible without a GitHub login. On macOS you can also run:

```sh
open 'netnewswire://theme/add?url=https%3A%2F%2Fgithub.com%2Fzengkaimin%2Ffolio-nnwtheme%2Freleases%2Flatest%2Fdownload%2FFolio.nnwtheme.zip'
```

Or download [Folio.nnwtheme.zip](https://github.com/zengkaimin/folio-nnwtheme/releases/latest/download/Folio.nnwtheme.zip) (also kept at [Folio.nnwtheme.zip](Folio.nnwtheme.zip)) and unzip it (`unzip Folio.nnwtheme.zip && open Folio.nnwtheme` on Mac; on iPhone/iPad tap `Folio.nnwtheme.zip` once in the **Files** app to unzip before importing via NetNewsWire's `+` button).

#### Editing `stylesheet.css` manually

NetNewsWire isolates every article view, so permanent settings live at the top of `Folio.nnwtheme/stylesheet.css` (*Settings → Appearance → Open Themes Folder* on Mac):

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

- `--calm-ui-lang`: Leave empty (`""`) to follow your OS language (`en` / `zh`), or lock to `"en"` / `"zh"`.
- `--calm-raindrop-token`: Create a Test Token in [Raindrop Settings → Integrations](https://app.raindrop.io/settings/integrations) → **Create new app** → **Create test token**.
- `--calm-diagram-style`: `"concise"` (Structure, default), `"causal"`, `"action"`, `"compare"`, or a custom instruction.

| Provider | Endpoint | Example model |
| --- | --- | --- |
| DeepSeek | `https://api.deepseek.com` | `deepseek-chat` |
| OpenAI | `https://api.openai.com/v1` | `gpt-4o-mini` |
| OpenRouter | `https://openrouter.ai/api/v1` | `openai/gpt-4o-mini` |
| Local Ollama | `http://localhost:11434/v1` *(set `OLLAMA_ORIGINS=*` if blocked)* | `qwen2.5:7b` |

</details>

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

## Highlights & Shortcuts

- **Kami Reading & Adaptive Rail**: Warm parchment light mode, warm olive-charcoal dark mode, and a quiet heading rail on Mac/iPad (rail-free compact layout on iPhone).
- **Streaming Bilingual Translation & AI Takeaways**: Paragraph-by-paragraph bilingual view, translation-only mode (tap any translated paragraph to peek at the original), and streaming AI summaries with clickable `[1]` paragraph citations.
- **Side-by-Side Highlights Drawer & Notes**: On Mac, clicking the highlight badge (or pressing `Shift + E`) slides in a non-modal right-side drawer while shifting the article left so no text is covered—jump to quotes, recolor with 4 ink dots, edit notes inline (`⌘/Ctrl + Enter` save, `Esc` cancel), or delete with 5-second undo.
- **Knowledge Diagram Studio**: Press `Shift + M` or click **AI Diagram** to render interactive [Obsidian Pele](https://pele.run/api) SVG diagrams (`1–4` switches lenses on Mac), drill into any node, jump back to cited paragraphs, and copy a complete Obsidian Markdown note.
- **Desktop Shortcuts**: `Shift + T` translate · `Shift + O` translation-only · `Shift + S` AI summary · `Shift + H` load Raindrop highlights · `Shift + E` toggle highlights drawer · `Shift + M` Knowledge Diagram Studio · with text selected: `1–4` highlight, `N` note, `Backspace` delete.
- **Privacy & Updates**: Nothing is sent to any LLM or Raindrop until you explicitly click Translate, Summary, Diagram, or Highlight. At most once a week on 250+ word articles, Folio checks `updates.json` on GitHub to show a faint release note line (disable JS for articles in NetNewsWire to opt out, or follow the [release feed](https://github.com/zengkaimin/folio-nnwtheme/releases.atom)).

---

## 中文安装说明

直接打开 **[Folio 安装与配置中心](https://zengkaimin.github.io/folio-nnwtheme/)**（右上角点「中文」，100% 本地运行、零上传、断网可用）：

1. **只想先装上用（纯阅读）**：点顶部 **一键安装到 NetNewsWire**，直接在 Mac / iPhone / iPad 上拉起 NetNewsWire 自动安装，免下载、免解压；界面语言自动跟随系统（中文设备开箱即中文）。
2. **开启 AI 翻译、速览或 Raindrop 高亮**：在同页下方贴入 API Key 与可选的 Raindrop Test Token：
   - **Mac 最省事**：先点上方一键直装，再点 **Mac：复制 1 行命令直接写入配置**，粘贴到「终端」回车即写入，无需重新下载或解压。
   - **Mac / iPhone / iPad 图形化导入**：点击 **下载 `Folio.nnwtheme.zip`**（浏览器内存本地打包，密钥默认不落盘），按下载后自动弹出的 2 步卡片完成导入即可。
3. 最后在 NetNewsWire 设置中选中 **Folio**（Mac：*设置 → 外观 → 文章主题*；iPhone / iPad：*设置 → 文章 → 主题*）。以后升级保留旧配置：Mac 直接点顶部 **Mac：保配置无损升级命令** 一行无损更新；iPhone / iPad 在旧版文章设置里点 **复制配置**，打开配置中心点 **粘贴旧配置**（或拖入旧包）即可 1 秒带入全部密钥并下载新版。

- **桌面端常用快捷键**：`Shift + T` 翻译 · `Shift + O` 仅看译文 · `Shift + S` 速览 · `Shift + H` 载入高亮 · `Shift + E` 开关右侧笔记抽屉 · `Shift + M` 知识图解；划选文字后按 `1–4` 四色高亮、`N` 批注、`Backspace` 删除。

---

## Development, Support & License

Folio follows NetNewsWire's [theme bundle format](https://github.com/Ranchero-Software/NetNewsWire/blob/main/Technotes/Themes.md) (`Info.plist`, `stylesheet.css`, `template.html`, `template7.3.html`).

```sh
scripts/validate.sh
npm run test:browser
npm run build:configurator
```

- **Feedback & Issues**: [Open a GitHub Issue](https://github.com/zengkaimin/folio-nnwtheme/issues/new?template=theme_issue.yml) or email `zengkaimin1991@gmail.com`. Pull requests welcome ([CONTRIBUTING.md](CONTRIBUTING.md)).
- **Credits**: Maintained by [zengkaimin](https://github.com/zengkaimin/folio-nnwtheme), built on **Calm** by [Raisul Chowdhury](https://raisul.xyz) (MIT), inspired by **Kami (紙)** typography, [Flexoki](https://stephango.com/flexoki) accents (MIT), and [Obsidian Pele](https://pele.run/api) diagrams.
- Not affiliated with NetNewsWire or Ranchero Software. Licensed under MIT ([LICENSE](LICENSE), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), [SECURITY.md](SECURITY.md)).
