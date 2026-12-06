# Changelog

## 1.1.3 - 2026-12-06

- **Safe, config-preserving upgrades (Mac, iPad & iPhone)**:
  - **In-article overwrite protection**: when Folio detects custom keys or
    preferences in `stylesheet.css`, the end-of-article update notice no longer
    triggers a raw `netnewswire://` overwrite that would wipe your keys; instead
    it copies your current config block to the clipboard and opens the Setup Hub
    (`#upgrade`) with zero secrets in the URL.
  - **1-click Paste Config restore**: the Setup Hub now highlights a quiet
    upgrade strip with **Paste Config** (plus global `⌘V` paste and a graceful
    manual paste box if Safari blocks clipboard reads) so iPhone, iPad, and Mac
    readers can carry over all 7 settings in one tap without hunting for an old
    `.zip` file.
  - **Mac 1-line lossless upgrade command**: new **Mac: Lossless Upgrade (Keep
    Keys)** button copies a safe subshell command that backs up your installed
    `Folio.nnwtheme/stylesheet.css` config block locally, pulls the latest
    release, merges your existing keys back in, and updates Folio in place.
- Theme version 5.

## 1.1.2 - 2026-12-04

- **Locked horizontal viewport on iPhone & iPad**: eliminated mobile horizontal
  page panning and wobble across articles and the Install Hub (`overflow-x:
  clip`, `overscroll-behavior-x: none`, `touch-action: pan-y pinch-zoom` on
  compact viewports), while automatically wrapping bare feed `<table>` elements
  in `.nnw-overflow`, constraining embedded `<svg>`, `<canvas>`, `<embed>`, and
  `<math>` blocks to the reading column, and breaking long URLs and inline
  `<code>` strings cleanly. Wide tables and code blocks continue scrolling
  smoothly inside their own containers.
- **Refined minimalist `1.5px` stroke iconography**: unified every icon across
  Folio's in-article toolbar, highlights bar, notes drawer, Knowledge Diagram
  Studio, code copy button, lightbox, and Web Install Hub onto a lighter,
  optically balanced geometric stroke system, including live `eye` / `eye-off`
  toggles on password fields and distinct icons for 1-tap app launch vs ZIP
  download.
- Theme version 4.

## 1.1.1 - 2026-11-30

- **Automatic system-language UI by default**: fresh unconfigured installs
  (`--calm-ui-lang: ""`) now follow your macOS / iOS system language (`en` on
  English systems, `zh` on Chinese systems) while still letting you lock to
  either language in Settings or the Web Configurator.
- **Direct link to the Web Configurator inside Settings**: users who install
  the default bundle from NetNewsWire Theme Marketplace now see a direct link
  to `https://zengkaimin.github.io/folio-nnwtheme/` inside the in-article
  Settings panel.
- **Clearer macOS & iOS install guidance**: updated the Web Configurator and
  bilingual README with explicit iOS Files unzip instructions (tap
  `Folio.nnwtheme.zip` before picking `Folio.nnwtheme` in NetNewsWire),
  Safari auto-unzip notes on Mac, honest "API key not set" summary states, and
  a clear two-path quick start for global and Chinese readers.
- Theme version 3.

## 1.1.0 - 2026-11-29

- **Right-side Highlights Drawer (desktop) & Bottom Sheet (mobile)**: on wide
  windows (`>= 900px`), opening Highlights & Notes now slides in a non-modal
  right-side drawer while smoothly shifting the article column left—zero text
  covered, so you can jump between highlights side by side without closing the
  drawer. Narrow windows and phones use a native-feeling bottom sheet that
  closes automatically after jumping.
- **Inline card editing**: every highlight card in the drawer now supports
  one-click 4-color recoloring, inline note editing (`⌘/Ctrl + Enter` to save,
  `Esc` to cancel without closing the drawer), and delete with 5-second undo
  positioned cleanly beside the drawer.
- **Quiet end-of-article notes entry**: when an article has highlights, a
  subtle hairline summary bar appears below the body with quick actions to open
  the highlights drawer or launch Knowledge Diagram Studio.
- **Privacy-first Web Configurator**: published a zero-dependency, offline-ready
  configurator at `https://zengkaimin.github.io/folio-nnwtheme/` (English by
  default with 1-click Chinese switch) so Mac, iPhone, and iPad users can
  generate a configured `Folio.nnwtheme.zip` locally without editing CSS files.
- Theme version 2.

## 1.0.0 - 2026-11-27

First release as **Folio** (`Folio.nnwtheme`, bundle ID
`com.zengkaimin.netnewswire.folio`, build 1), evolved from Calm 1.4.4 (MIT).

- **Rebranded to Folio**: independent theme identity, bundle (`Folio.nnwtheme` /
  `Folio.nnwtheme.zip`), update channel (`zengkaimin/folio-nnwtheme`), and
  configuration block markers (`/* ==== Folio 双语翻译配置：开始/结束 ==== */`).
- **Kami · 紙 visual redesign**: warm parchment light palette (`#f5f4ed` paper,
  `#faf9f5` ivory surfaces, `#1B365D` single ink-blue accent), warm olive-charcoal
  dark mode (`#141413`) with gentle image softening, system serif stack
  (`TsangerJinKai02` / `Charter` / `Source Han Serif SC` / `Songti SC` /
  `YuMincho`), `lining-nums tabular-nums`, and traditional CJK emphasis dots
  for `<em>`.
- **Bilingual UI & CJK/EN/JA translation**: added `--calm-ui-lang` (`zh`, `en`,
  `auto`) with instant live switching across all UI surfaces, one-tap target
  language presets (`中文` / `日本語` / `English`), Japanese Kana detection and
  `lang="ja"` Mincho typography, streaming paragraph-by-paragraph SSE
  translation, and translation-only mode with tap-to-peek original text.
- **AI takeaways & Knowledge Diagram Studio**: streaming 3–5 bullet takeaways
  with clickable `[1]` source citations; interactive Obsidian Pele SVG diagram
  studio (`结构 / 因果 / 行动 / 对比` with `1–4` Mac shortcuts), click-to-drill
  nodes, multi-tab state persistence, and one-click Obsidian Markdown export.
- **Raindrop.io highlights & margin notes**: four-color highlights synced to
  Raindrop.io, margin notes on wide windows, scroll-edge highlight map,
  near-selection touch toolbar for iOS/iPadOS, 5-second undo on delete, and
  an overview sheet with Markdown export.
- **Reading craft & polish**: image gallery lightbox with 2× zoom and light-paper
  backing in dark mode, one-click code block copy, hybrid EN/CJK reading time,
  modal focus fade, and `@media (hover: hover)` touch polish.
- Theme version 1.

---

*Earlier upstream history from Calm (MIT):*

## 1.4.4 - 2026-11-24

- Empty paragraphs and divs that feeds leave behind, such as an editor's
  blank line or Blogger's separators, no longer add gaps. A block is hidden
  only when it has no text, no media, and nothing a link could point to.
  Blocks drawn with a border or background stay, and a clearing block keeps
  clearing floats without taking space.
- Feed blocks with a fixed width now stay inside the reading measure.
  WordPress's classic image captions (`style="width: 1034px"`) pushed images
  off the edge of an iPhone screen.
- Substack's restack and expand buttons under images are hidden, since they
  only work on Substack.
- In the two weeks after a new Calm release, long articles end with one
  faint line, "Calm 1.4.5 is out. Update", that installs it. Calm reads
  `updates.json` from GitHub at most once a week, only from articles of 250
  words or more, and sends nothing about the article.
- The README now points to Calm's release feed, so you can hear about new
  versions in NetNewsWire.
- Theme version 15.

## 1.4.3 - 2026-11-19

- The reading map now reaches the end of every article. Headings that all
  fit on the article's last screen each get their own stretch of scrolling,
  so each one can become the current section, and the "Bottom" depth marker
  scrolls to the true end instead of stopping about 96px short.
- On iPhone and iPad, article text follows the system text size (Dynamic
  Type), the way NetNewsWire's own theme does. Default sizes are unchanged.
- Theme version 14.

## 1.4.2 - 2026-11-18

- Fixed NetNewsWire footnote popovers, which rendered with every line stacked
  on top of the others because the popover inherited the superscript's zero
  line height and reduced size
  ([#13](https://github.com/raisulchowdhury/calm-nnwtheme/issues/13)). The
  popover and footnote marker now use Calm's light and dark surfaces.
- Added `template7.3.html` so NetNewsWire 7.3 and later place an article's
  primary media above the body and its other enclosures below it, inside the
  reading measure, with quiet captions.
- Shipped the compact paragraph wrapping fix from August under its own version
  number.
- The reading map now watches the whole article, including 7.3 media, so a
  late-loading cover image or enclosure refreshes its markers.
- After you click a section on the reading map, that section is now the one
  marked as current. Before, the map often highlighted and labeled the
  previous section, because the heading landed a fraction of a pixel below
  the marker line.
- Credited Flexoki for the dark palette's base values.
- Bumped the internal theme version to `13`.

## 1.4.1 - 2026-08-23

- Fixed the compact iPhone cascade so the intended one-point type bump and
  `1.48` line-height rhythm both take effect without flattening text-size
  preferences.
- Removed global light-mode image blending so illustrations, screenshots,
  transparency, and authored colors render as supplied.
- Throttled scroll-driven map updates with `requestAnimationFrame` and cached
  target offsets between layout changes.
- Recalculated map geometry after viewport changes, media loads, and observed
  article-height changes.
- Marked the active destination with `aria-current="location"` and preserved
  clean listener, observer, and animation-frame teardown across Split View.
- Hardened the existing heading-map selection around coherent hierarchy,
  removed duplicate and utility headings, capped body markers at eight, and
  hid the map below two viewport heights while watching for late content growth.
- Added WebKit browser coverage for compact typography, article length,
  heading hierarchy, image/video/audio fixtures and media growth, Split View,
  and accessibility, plus canonical Chromium screenshot comparisons.
- Bumped the internal theme version to `12`.

## 1.4.0 - 2026-07-24

- Strengthened the responsive article-title hierarchy on rail-capable layouts
  while preserving compact title sizing and spacing.
- Moved the reading map beside the centered article without changing the
  `41.5625rem` reading measure.
- Added source identity and conditional reading time to the opening metadata;
  estimates appear only at four minutes or longer.
- Normalized missing author, date, feed, and read-time fields so metadata never
  leaves orphaned or doubled separators.
- Removed the visible word count and persistent statistics footer.
- Added an intent-revealed active-section label on wide precise-pointer
  layouts, while keeping iPad marker-only and compact layouts rail-free.
- Tuned the active-section label threshold to `1080px` for normal full-window
  NetNewsWire article panes.
- Added live rail teardown and restoration across iPad Split View transitions,
  including pointer, scroll, and resize listener cleanup.
- Expanded the public screenshot set across desktop, iPad, iPhone, light, dark,
  structured, and image-first articles.
- Added macOS release validation and focused contribution, support, conduct,
  and security guidance for the public repository.
- Extended release validation and bumped the internal theme version to `11`.

## 1.3.1 - 2026-07-24

- Added system-accent keyboard focus treatment to the section rail.
- Enlarged title, metadata, disclosure, and wide iPad rail touch targets to 44 points without changing their visual weight.
- Improved reading-statistics contrast in light and dark appearances.
- Refreshed the desktop and iPhone screenshots to match the current theme.
- Added validation coverage for interaction polish and bumped the internal theme version to `10`.

## 1.3.0 - 2026-06-26

- Removed the section rail from compact mobile layouts so phone reading is quieter and no longer reserves a left rail gutter.
- Tightened compact mobile side padding so phone articles feel less inset under NetNewsWire's chrome.
- Tightened compact mobile line height for denser phone reading without changing desktop rhythm.
- Fixed structured articles whose duplicate title heading caused the desktop rail to fall back to generic scroll-depth markers.
- Kept the section rail on wider tablet and desktop layouts.
- Prevented compact mobile layouts from initializing rail interaction JavaScript.
- Added validation checks for theme/preview script parity, compact rail behavior, and package/source alignment.
- Bumped the internal theme version to `9`.

## 1.2.1 - 2026-06-25

- Restored `Calm.nnwtheme.zip` to the repository root so the installable package is visible from GitHub's file list.
- Kept the package content aligned with the `Version` 8 theme source; no theme template or stylesheet behavior changed.

## 1.2.0 - 2026-06-10

- Held pointer capture while scrubbing the section rail so a drag no longer ends early when the pointer drifts off the narrow rail.
- Added quiet styling for `mark`, `kbd`, definition lists, `details`/`summary`, and `audio` so common feed content no longer falls back to browser defaults.
- Enabled `text-wrap: pretty` on paragraphs and list items where supported.
- Removed an accidentally re-committed `Calm.nnwtheme.zip` from the repository; zips are published through GitHub Releases.
- Bumped the internal theme version to `8`.

## 1.1.4 - 2026-06-05

- Switched the section rail to hybrid targets: heading anchors for structured articles, scroll-depth markers otherwise.
- Added tap-and-drag scrubbing on the section rail.
- Tweaked mobile section marker visibility.
- Bumped the internal theme version to `7`.

## 1.1.3 - 2026-06-05

- Removed the top reading progress bar from reader views.
- Bumped the internal theme version to `6`.

## 1.1.2 - 2026-06-05

- Changed the section rail to use major headings only when an article has five or more filtered headings.
- Added a five-marker scroll-depth rail for articles with four or fewer filtered headings.
- Kept marker jumps inside the reader view with top breathing room.
- Bumped the internal theme version to `5`.

## 1.1.1 - 2026-06-05

- Updated the installer author website to `https://raisul.xyz`.
- Bumped the internal theme version to `4`.

## 1.1.0 - 2026-06-05

- Reworked the generated section rail into a lower-contrast marker stack for desktop and mobile.
- Limited section markers to the article title and major body headings so lower-level subheads do not make the rail feel random.
- Kept marker clicks inside the reader view and added scroll breathing room for section jumps.
- Bumped the internal theme version to `3`.

## 1.0.1 - 2026-05-18

- Increased the iOS article font size while preserving NetNewsWire Dynamic Type behavior.
- Bumped the internal theme version to `2`.

## 1.0.0 - 2026-05-18

- Initial Calm theme for NetNewsWire on macOS and iOS.
- Added light and dark appearances, serif article typography, desktop section rail, reading progress, and read-time footer.
