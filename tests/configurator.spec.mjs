import { expect, test } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { crc32, inflateRawSync } from "node:zlib";

function extractZipFiles(zipBuffer) {
	const view = new DataView(zipBuffer.buffer, zipBuffer.byteOffset, zipBuffer.byteLength);
	let eocdPos = -1;
	for (let i = zipBuffer.length - 22; i >= Math.max(0, zipBuffer.length - 65557); i--) {
		if (view.getUint32(i, true) === 0x06054b50) {
			eocdPos = i;
			break;
		}
	}
	if (eocdPos === -1) throw new Error("Missing ZIP EOCD signature");
	const totalEntries = view.getUint16(eocdPos + 10, true);
	const cdOffset = view.getUint32(eocdPos + 16, true);
	const files = new Map();
	let pos = cdOffset;

	for (let idx = 0; idx < totalEntries; idx++) {
		expect(view.getUint32(pos, true)).toBe(0x02014b50);
		const method = view.getUint16(pos + 10, true);
		const expectedCrc = view.getUint32(pos + 16, true);
		const compSize = view.getUint32(pos + 20, true);
		const uncompSize = view.getUint32(pos + 24, true);
		const nameLen = view.getUint16(pos + 28, true);
		const extraLen = view.getUint16(pos + 30, true);
		const commentLen = view.getUint16(pos + 32, true);
		const localOffset = view.getUint32(pos + 42, true);
		const name = zipBuffer.subarray(pos + 46, pos + 46 + nameLen).toString("utf8");
		pos += 46 + nameLen + extraLen + commentLen;

		expect(view.getUint32(localOffset, true)).toBe(0x04034b50);
		const localNameLen = view.getUint16(localOffset + 26, true);
		const localExtraLen = view.getUint16(localOffset + 28, true);
		const dataStart = localOffset + 30 + localNameLen + localExtraLen;
		const slice = zipBuffer.subarray(dataStart, dataStart + compSize);
		const raw = method === 0 ? slice : inflateRawSync(slice);
		expect(raw.length).toBe(uncompSize);
		expect(crc32(raw) >>> 0).toBe(expectedCrc);
		if (!name.endsWith("/")) {
			files.set(name, raw.toString("utf8"));
		}
	}
	return files;
}

const root = process.cwd();
const builtHtmlPath = resolve(root, "dist-site/index.html");
const CONFIG_URL = "https://configurator.folio.test/";

function ensureBuiltHtml() {
	execFileSync(process.execPath, [resolve(root, "scripts/build-configurator.mjs")], {
		cwd: root,
		stdio: "pipe",
	});
	return readFileSync(builtHtmlPath, "utf8");
}

const builtHtml = ensureBuiltHtml();

test("@webkit installs via 1-tap link, generates valid local zip + post-download modal + working Mac apply command, keeps secrets out of localStorage by default, and re-imports old zips", async ({
	page,
}) => {
	const unexpectedRequests = [];
	await page.addInitScript(() => {
		window.__copiedText = "";
		window.__clipReadFail = false;
		Object.defineProperty(navigator, "clipboard", {
			configurable: true,
			value: {
				writeText: async (text) => {
					window.__copiedText = String(text);
				},
				readText: async () => {
					if (window.__clipReadFail) throw new Error("NotAllowedError");
					return window.__copiedText;
				},
			},
		});
	});
	await page.route("**/*", async (route) => {
		const url = route.request().url();
		if (url === CONFIG_URL) {
			await route.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: builtHtml });
			return;
		}
		if (url === "https://api.deepseek.com/v1/models") {
			await route.fulfill({
				status: 200,
				contentType: "application/json",
				body: JSON.stringify({ data: [{ id: "deepseek-chat" }, { id: "deepseek-reasoner" }] }),
			});
			return;
		}
		unexpectedRequests.push(url);
		await route.abort();
	});

	await page.goto(CONFIG_URL);

	// Default English UI, 1-tap netnewswire:// direct install link, feedback email & 1-click Chinese switch
	await expect(page.locator(".brandTitle")).toHaveText("Folio");
	await expect(page.locator("html")).toHaveAttribute("lang", "en");
	await expect(page.locator("#directInstallLink")).toHaveAttribute(
		"href",
		"netnewswire://theme/add?url=https%3A%2F%2Fgithub.com%2Fzengkaimin%2Ffolio-nnwtheme%2Freleases%2Flatest%2Fdownload%2FFolio.nnwtheme.zip",
	);
	await expect(page.locator("#moreOptions")).not.toHaveAttribute("open", "");
	await expect(page.locator("#downloadBtnText")).toHaveText("Download Folio.nnwtheme.zip");
	await expect(page.locator('a[href^="mailto:zengkaimin1991@gmail.com"]')).toBeVisible();

	await page.locator('[data-page-lang="zh"]').click();
	await expect(page.locator("#downloadBtnText")).toHaveText("下载 Folio.nnwtheme.zip");
	await expect(page.locator("#directInstallLink")).toContainText("一键安装到 NetNewsWire");
	await page.locator('[data-page-lang="en"]').click();
	await expect(page.locator("#downloadBtnText")).toHaveText("Download Folio.nnwtheme.zip");

	// Preview install steps modal before downloading, switch to iOS steps, and dismiss via Escape
	await page.locator("#openStepsBtn").click();
	await expect(page.locator("#installModal")).toBeVisible();
	await expect(page.locator("#installModalTitle")).toHaveText("How to import Folio.nnwtheme.zip");
	await page.locator("#switchModalPlatform").click();
	await expect(page.locator("#installModalSteps")).toContainText("tap Folio.nnwtheme.zip once");
	await page.keyboard.press("Escape");
	await expect(page.locator("#installModal")).toBeHidden();

	// Pick DeepSeek preset (without key yet -> honest status), expand optional settings, then add key + Raindrop Token
	await page.locator('[data-provider="deepseek"]').click();
	await expect(page.locator("#endpointInput")).toHaveValue("https://api.deepseek.com");
	await expect(page.locator("#modelInput")).toHaveValue("deepseek-chat");
	await expect(page.locator("#sumAiVal")).toHaveText("DeepSeek · API key not set");

	await page.locator("#moreOptions > summary").click();
	await expect(page.locator("#moreOptions")).toHaveAttribute("open", "");
	await page.locator('[data-ui-lang="en"]').click();
	await page.locator('[data-target="日本語"]').click();
	await page.locator('[data-diagram="causal"]').click();
	await page.locator("#apiKeyInput").fill('sk-secret-"test"');
	await expect(page.locator("#toggleApiKey svg circle")).toHaveCount(1);
	await page.locator("#toggleApiKey").click();
	await expect(page.locator("#apiKeyInput")).toHaveAttribute("type", "text");
	await expect(page.locator("#toggleApiKey svg circle")).toHaveCount(0);
	await page.locator("#toggleApiKey").click();
	await expect(page.locator("#apiKeyInput")).toHaveAttribute("type", "password");
	await expect(page.locator("#toggleApiKey svg circle")).toHaveCount(1);
	await expect(page.locator("#sumAiVal")).toHaveText("DeepSeek · deepseek-chat → 日本語");
	await page.locator("#raindropInput").fill("rd-token-999");

	// Zero network requests before explicitly clicking Fetch Models or Download
	expect(unexpectedRequests).toEqual([]);

	// Trigger ZIP download locally & confirm focused post-download modal appears
	const [download] = await Promise.all([
		page.waitForEvent("download"),
		page.locator("#downloadZipBtn").click(),
	]);
	expect(download.suggestedFilename()).toBe("Folio.nnwtheme.zip");
	expect(unexpectedRequests).toEqual([]);
	await expect(page.locator("#installModal")).toBeVisible();
	await expect(page.locator("#installModalTitle")).toHaveText("Downloaded! Quick finish");
	await page.locator("#installModalDone").click();
	await expect(page.locator("#installModal")).toBeHidden();

	// Copy 1-line Mac apply command and verify it runs cleanly in place without touching the user's real HOME
	await page.locator("#copyMacCmdBtn").click();
	const macCmd = await page.evaluate(() => window.__copiedText);
	expect(macCmd).toContain("/usr/bin/perl");
	expect(macCmd).not.toContain("exit 1");

	const tempDir = mkdtempSync(join(tmpdir(), "folio-cfg-test-"));
	try {
		const zipPath = join(tempDir, "Folio.nnwtheme.zip");
		await download.saveAs(zipPath);

		// Verify archive structure, CRC-32 checksums, and all 4 files with zero external binary deps
		const zipFiles = extractZipFiles(readFileSync(zipPath));
		expect([...zipFiles.keys()].sort()).toEqual([
			"Folio.nnwtheme/Info.plist",
			"Folio.nnwtheme/stylesheet.css",
			"Folio.nnwtheme/template.html",
			"Folio.nnwtheme/template7.3.html",
		]);

		for (const identicalFile of ["Info.plist", "template.html", "template7.3.html"]) {
			expect(zipFiles.get(`Folio.nnwtheme/${identicalFile}`)).toBe(
				readFileSync(resolve(root, "Folio.nnwtheme", identicalFile), "utf8"),
			);
		}
		const generatedCss = zipFiles.get("Folio.nnwtheme/stylesheet.css");
		expect(generatedCss).toContain('\t--calm-translate-endpoint: "https://api.deepseek.com";');
		expect(generatedCss).toContain('\t--calm-translate-key: "sk-secret-\\"test\\"";');
		expect(generatedCss).toContain('\t--calm-translate-model: "deepseek-chat";');
		expect(generatedCss).toContain('\t--calm-translate-target: "日本語";');
		expect(generatedCss).toContain('\t--calm-raindrop-token: "rd-token-999";');
		expect(generatedCss).toContain('\t--calm-diagram-style: "causal";');
		expect(generatedCss).toContain('\t--calm-ui-lang: "en";');

		// Execute the copied Mac apply command against a sandboxed fake HOME (when /usr/bin/perl is present)
		if (existsSync("/usr/bin/perl")) {
			const fakeHome = join(tempDir, "fake-home");
			mkdirSync(fakeHome, { recursive: true });
			const missingOut = execFileSync("bash", ["-c", macCmd], {
				env: { ...process.env, HOME: fakeHome },
				encoding: "utf8",
			});
			expect(missingOut).toContain("Folio is not installed yet");

			const fakeThemeDir = join(
				fakeHome,
				"Library/Containers/com.ranchero.NetNewsWire-Evergreen/Data/Library/Application Support/NetNewsWire/Themes/Folio.nnwtheme",
			);
			mkdirSync(fakeThemeDir, { recursive: true });
			const fakeCssPath = join(fakeThemeDir, "stylesheet.css");
			copyFileSync(resolve(root, "Folio.nnwtheme/stylesheet.css"), fakeCssPath);

			const appliedOut = execFileSync("bash", ["-c", macCmd], {
				env: { ...process.env, HOME: fakeHome },
				encoding: "utf8",
			});
			expect(appliedOut).toContain("Folio settings applied");
			expect(readFileSync(fakeCssPath, "utf8")).toBe(generatedCss);
		}

		// Offline single-file HTML export must strip secrets cleanly and hide modal
		await page.locator("#privacyToggle").click();
		const [offlineDownload] = await Promise.all([
			page.waitForEvent("download"),
			page.locator("#saveOfflineTop").click(),
		]);
		expect(offlineDownload.suggestedFilename()).toMatch(/^folio-configurator-v[\d.]+\.html$/);
		const offlinePath = join(tempDir, "offline.html");
		await offlineDownload.saveAs(offlinePath);
		const offlineHtml = readFileSync(offlinePath, "utf8");
		expect(offlineHtml).toContain('id="folio-bundle"');
		expect(offlineHtml).not.toContain("sk-secret");
		expect(offlineHtml).not.toContain("rd-token-999");

		// Reload: non-sensitive prefs stay, secrets MUST NOT persist by default
		await page.reload();
		await expect(page.locator("#endpointInput")).toHaveValue("https://api.deepseek.com");
		await expect(page.locator("#modelInput")).toHaveValue("deepseek-chat");
		await page.locator("#moreOptions > summary").click();
		await expect(page.locator("#targetInput")).toHaveValue("日本語");
		await expect(page.locator("#apiKeyInput")).toHaveValue("");
		await expect(page.locator("#raindropInput")).toHaveValue("");

		// Clear all, then re-import the generated ZIP locally to recover all 7 fields
		await page.locator("#clearStorageBtn").click();
		await expect(page.locator("#endpointInput")).toHaveValue("");
		await page.locator("#importFile").setInputFiles(zipPath);
		await expect(page.locator("#endpointInput")).toHaveValue("https://api.deepseek.com");
		await expect(page.locator("#apiKeyInput")).toHaveValue('sk-secret-"test"');
		await expect(page.locator("#raindropInput")).toHaveValue("rd-token-999");
		await expect(page.locator("#targetInput")).toHaveValue("日本語");

		// Copy CSS block (now containing all 7 fields), clear, then restore via 1-click Paste Config + fallback paste box
		await page.locator("#copyCssBtn").click();
		const copiedCssBlock = await page.evaluate(() => window.__copiedText);
		await page.locator("#clearStorageBtn").click();
		await expect(page.locator("#endpointInput")).toHaveValue("");
		await expect(page.locator("#apiKeyInput")).toHaveValue("");

		// #upgrade hash highlights the upgrade strip cleanly
		await page.evaluate(() => { location.hash = "#upgrade"; });
		await expect(page.locator("#upgradeStrip")).toHaveClass(/is-focused/);

		// 1-click clipboard restore recovers all 7 fields with zero uploads
		await page.locator("#pasteConfigBtn").click();
		await expect(page.locator("#endpointInput")).toHaveValue("https://api.deepseek.com");
		await expect(page.locator("#apiKeyInput")).toHaveValue('sk-secret-"test"');
		await expect(page.locator("#raindropInput")).toHaveValue("rd-token-999");
		await expect(page.locator("#targetInput")).toHaveValue("日本語");

		// Graceful fallback textarea when browser blocks navigator.clipboard.readText()
		await page.locator("#clearStorageBtn").click();
		await page.evaluate(() => { window.__clipReadFail = true; });
		await page.locator("#pasteConfigBtn").click();
		await expect(page.locator("#pasteFallbackBox")).toBeVisible();
		await page.locator("#pasteFallbackInput").fill(copiedCssBlock);
		await expect(page.locator("#pasteFallbackBox")).toBeHidden();
		await expect(page.locator("#apiKeyInput")).toHaveValue('sk-secret-"test"');
		await expect(page.locator("#raindropInput")).toHaveValue("rd-token-999");

		// Copy Mac lossless upgrade command and execute it end-to-end against a sandboxed fake HOME (when macOS ditto + perl exist)
		await page.locator("#copyMacUpgradeBtn").click();
		const macUpgradeCmd = await page.evaluate(() => window.__copiedText);
		expect(macUpgradeCmd).toContain("/usr/bin/perl");
		expect(macUpgradeCmd).toContain("/usr/bin/ditto");
		if (existsSync("/usr/bin/perl") && existsSync("/usr/bin/ditto")) {
			const upgradeHome = join(tempDir, "upgrade-home");
			const upgradeThemeDir = join(
				upgradeHome,
				"Library/Containers/com.ranchero.NetNewsWire-Evergreen/Data/Library/Application Support/NetNewsWire/Themes/Folio.nnwtheme",
			);
			mkdirSync(upgradeThemeDir, { recursive: true });
			// Seed an old configured stylesheet.css (with user's keys) and verify lossless upgrade preserves them byte-for-byte
			copyFileSync(resolve(root, "Folio.nnwtheme/stylesheet.css"), join(upgradeThemeDir, "stylesheet.css"));
			execFileSync("bash", ["-c", macCmd], {
				env: { ...process.env, HOME: upgradeHome },
				encoding: "utf8",
			});
			const localZipUrl = "file://" + resolve(root, "Folio.nnwtheme.zip");
			const offlineUpgradeCmd = macUpgradeCmd.replace(
				"https://github.com/zengkaimin/folio-nnwtheme/releases/latest/download/Folio.nnwtheme.zip",
				localZipUrl,
			);
			const upgradeOut = execFileSync("bash", ["-c", offlineUpgradeCmd], {
				env: { ...process.env, HOME: upgradeHome },
				encoding: "utf8",
			});
			expect(upgradeOut).toContain("existing settings preserved");
			expect(readFileSync(join(upgradeThemeDir, "stylesheet.css"), "utf8")).toBe(generatedCss);
			expect(readFileSync(join(upgradeThemeDir, "Info.plist"), "utf8")).toBe(
				readFileSync(resolve(root, "Folio.nnwtheme/Info.plist"), "utf8"),
			);
		}

		// Explicit opt-in Fetch Models contacts only the user's endpoint
		await page.locator("#fetchModelsBtn").click();
		await expect(page.locator(".modelChip", { hasText: "deepseek-reasoner" })).toBeVisible();
		await page.locator(".modelChip", { hasText: "deepseek-reasoner" }).click();
		await expect(page.locator("#modelInput")).toHaveValue("deepseek-reasoner");
		expect(unexpectedRequests).toEqual([]);
	} finally {
		rmSync(tempDir, { recursive: true, force: true });
	}
});

test("@webkit hides the Mac-only terminal shortcut cleanly on iPhone Safari", async ({ browser }) => {
	const ctx = await browser.newContext({
		viewport: { width: 390, height: 844 },
		userAgent:
			"Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
	});
	try {
		const page = await ctx.newPage();
		await page.route("**/*", async (route) => {
			if (route.request().url() === CONFIG_URL) {
				await route.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: builtHtml });
				return;
			}
			await route.abort();
		});
		await page.goto(CONFIG_URL);
		await expect(page.locator("#directInstallLink")).toBeVisible();
		await expect(page.locator("#downloadZipBtn")).toBeVisible();
		await expect(page.locator("#copyMacCmdBtn")).toBeHidden();
		await expect(page.locator("#copyMacUpgradeBtn")).toBeHidden();
		await expect(page.locator("#macCmdHint")).toBeHidden();
		await expect(page.locator("#pasteConfigBtn")).toBeVisible();
		const widths = await page.evaluate(() => ({
			vw: document.documentElement.clientWidth,
			docW: document.documentElement.scrollWidth,
			bodyW: document.body.scrollWidth,
		}));
		expect(widths.docW).toBe(widths.vw);
		expect(widths.bodyW).toBe(widths.vw);
		await page.locator("#openStepsBtn").click();
		await expect(page.locator("#installModalSteps")).toContainText("tap Folio.nnwtheme.zip once");
	} finally {
		await ctx.close();
	}
});
