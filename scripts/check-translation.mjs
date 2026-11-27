import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { extractInlineScript } from "./extract-inline-script.mjs";

const REPOSITORY = "zengkaimin/folio-nnwtheme";
const paths = ["Folio.nnwtheme/template.html", "Folio.nnwtheme/template7.3.html", "preview/index.html"];
const stylesheet = readFileSync("Folio.nnwtheme/stylesheet.css", "utf8");

// Readers keep their endpoint and key in a block at the very top of
// stylesheet.css; the repository ships it empty.
const configStart = "/* ==== Folio 双语翻译配置：开始 ==== */";
const configEnd = "/* ==== Folio 双语翻译配置：结束 ==== */";
assert.ok(stylesheet.startsWith(configStart + "\n"), "stylesheet.css should open with the translation settings block");
const configBlock = stylesheet.slice(0, stylesheet.indexOf(configEnd) + configEnd.length);
assert.equal((stylesheet.match(/--calm-translate-[a-z]+:/g) || []).length, 4, "settings should be declared once, in the block");
for (const name of ["endpoint", "key", "model", "target"]) {
	assert.ok(configBlock.includes(`\t--calm-translate-${name}: "";\n`), `the shipped ${name} setting should be empty`);
}
assert.ok(configBlock.includes('\t--calm-raindrop-token: "";\n'), "the shipped Raindrop token should be empty");
assert.ok(configBlock.includes('\t--calm-diagram-style: "";\n'), "the shipped diagram style should be empty");
assert.ok(configBlock.includes('\t--calm-ui-lang: "";\n'), "the shipped UI language setting should be empty");
assert.ok(!/\[\[[\w-]+\]\]/.test(configBlock), "the settings block must not contain NetNewsWire tags");

const normalize = (html) => html.replace(/\s+/g, " ").trim();
const markup = paths.map((path) => {
	const html = readFileSync(path, "utf8");
	const match = html.match(/<aside class="calmTranslate"[\s\S]*?<\/aside>/);
	const footer = html.match(/<footer class="calmFooter"[\s\S]*?<\/footer>/);
	assert.ok(match, `${path} should include the translation controls and settings form`);
	assert.ok(footer, `${path} should include the narrow-screen footer settings entry`);
	assert.ok(
		html.indexOf('<div class="articleTitle">') < html.indexOf(match[0]) &&
			html.indexOf(match[0]) < html.indexOf("</header>"),
		`${path} should place the translation controls inside the article header after the title, beside metadata`,
	);
	assert.ok(!html.includes("data-calm-config"), `${path} should read lasting settings from stylesheet.css only`);
	return `${normalize(match[0])}\n${normalize(footer[0])}`;
});
for (const [index, path] of paths.entries()) {
	assert.equal(markup[index], markup[0], `${path} should use the same translation markup as template.html`);
}

for (const path of paths) {
	const html = readFileSync(path, "utf8");
	const script = extractInlineScript(path);
	// NetNewsWire replaces double-bracket tags anywhere in the template.
	assert.ok(!/\[\[[\w-]+\]\]/.test(script), `${path} script must not contain a NetNewsWire tag`);
	assert.ok(script.includes('var API = "https://api.raindrop.io/rest/v1";'), `${path} should keep highlights in Raindrop`);
	assert.ok(!/\[\[[\w-]+\]\]/.test(markup[0]), `${path} translation markup must not contain NetNewsWire tags`);
	assert.match(script, /stream: true/, `${path} should request a streamed reply`);
	assert.match(script, /\/chat\/completions/, `${path} should call an OpenAI-compatible endpoint`);
	assert.match(script, /localStorage\.setItem\(SETTINGS_KEY/, `${path} should keep settings for the visit`);
	assert.match(script, /getPropertyValue\(THEME_PROPERTIES\[key\]\)/, `${path} should read settings from stylesheet.css`);
	assert.ok(script.includes(configStart) && script.includes(configEnd), `${path} should copy a block that replaces the one in stylesheet.css`);
	assert.ok(
		script.includes(`https://raw.githubusercontent.com/${REPOSITORY}/main/updates.json`),
		`${path} should check this repository for updates`,
	);
	assert.ok(
		html.includes(`github.com%2F${REPOSITORY.replace("/", "%2F")}%2Freleases%2Flatest%2Fdownload%2FFolio.nnwtheme.zip`),
		`${path} should install updates from this repository`,
	);
}

for (const path of [...paths, "README.md", "CONTRIBUTING.md", "SECURITY.md"]) {
	assert.ok(
		!readFileSync(path, "utf8").includes("raisulchowdhury/calm-nnwtheme") &&
			!readFileSync(path, "utf8").includes("raisulchowdhury%2Fcalm-nnwtheme"),
		`${path} should not point to the upstream repository`,
	);
}

assert.ok(
	stylesheet.includes(".calmTranslationsHidden .calmTranslation {\n\tdisplay: none;"),
	"hidden translations should take no space",
);
assert.match(
	stylesheet,
	/@media print \{\n\t\.calmTranslate,\n\t\.calmFooter,\n\t\.calmHighlightBar,\n\t\.calmHighlightMap,\n\t\.calmNoteMargin,\n\t\.calmNoteCard \{\n\t\tdisplay: none !important;/,
	"translation and highlight controls should not print",
);
assert.match(
	stylesheet,
	/@media \(min-width: 1000px\) \{\n\t\.calmTranslate \{\n\t\tposition: fixed;/,
	"wide windows should keep the translation controls in the corner",
);
assert.equal(
	(stylesheet.match(/--reader-translation: #/g) || []).length,
	2,
	"translations should have a light and a dark text color",
);

// Regression guard: iOS @supports dock/lightbox overrides must come
// after their equal-specificity base rules so they are never clobbered.
const baseDockBottom = stylesheet.indexOf(".calmHighlightBar.is-dock-bottom {\n\tbottom: max(16px");
const iosDockBottom = stylesheet.indexOf(".calmHighlightBar.is-dock-bottom {\n\t\t\tbottom: max(92px");
assert.ok(baseDockBottom > -1 && iosDockBottom > baseDockBottom, "iOS bottom dock clearance must follow base .is-dock-bottom");

const baseLightboxBar = stylesheet.indexOf(".calmLightboxBar {\n\tdisplay: flex;");
const iosLightboxBar = stylesheet.indexOf(".calmLightboxBar {\n\t\t\tpadding-top: max(124px");
assert.ok(baseLightboxBar > -1 && iosLightboxBar > baseLightboxBar, "iOS lightbox top clearance must follow base .calmLightboxBar");
