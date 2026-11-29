import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const outDir = resolve(root, "dist-site");
const pkg = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
const infoPlist = readFileSync(resolve(root, "Folio.nnwtheme/Info.plist"), "utf8");
const buildMatch = /<key>Version<\/key>\s*<integer>(\d+)<\/integer>/.exec(infoPlist);
const build = buildMatch ? Number(buildMatch[1]) : 1;

const files = {
	"Info.plist": infoPlist,
	"stylesheet.css": readFileSync(resolve(root, "Folio.nnwtheme/stylesheet.css"), "utf8"),
	"template.html": readFileSync(resolve(root, "Folio.nnwtheme/template.html"), "utf8"),
	"template7.3.html": readFileSync(resolve(root, "Folio.nnwtheme/template7.3.html"), "utf8"),
};

// Safety guard: never embed a stylesheet that contains populated user secrets.
for (const prop of [
	"--calm-translate-endpoint",
	"--calm-translate-key",
	"--calm-translate-model",
	"--calm-translate-target",
	"--calm-raindrop-token",
	"--calm-diagram-style",
	"--calm-ui-lang",
]) {
	if (!files["stylesheet.css"].includes(`\t${prop}: "";\n`)) {
		console.error(`Refusing to build configurator: ${prop} is not empty in Folio.nnwtheme/stylesheet.css.`);
		process.exit(1);
	}
}

const templateHtml = readFileSync(resolve(root, "site/configurator.html"), "utf8");
const marker = "__FOLIO_BUNDLE_JSON__";
if (!templateHtml.includes(marker)) {
	console.error("site/configurator.html is missing the bundle placeholder.");
	process.exit(1);
}

const safeJson = JSON.stringify({
	version: pkg.version,
	build,
	files,
})
	.replace(/</g, "\\u003c")
	.replace(/\u2028/g, "\\u2028")
	.replace(/\u2029/g, "\\u2029");

// Use a replacer function so literal "$" tokens inside theme scripts are never expanded.
const outputHtml = templateHtml.replace(marker, () => safeJson);

mkdirSync(outDir, { recursive: true });
writeFileSync(resolve(outDir, "index.html"), outputHtml, "utf8");
writeFileSync(resolve(outDir, ".nojekyll"), "", "utf8");
console.log(`Built dist-site/index.html for Folio v${pkg.version} (build ${build}), ${Buffer.byteLength(outputHtml)} bytes.`);
