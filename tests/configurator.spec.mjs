import { expect, test } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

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

test("@webkit generates a valid Folio.nnwtheme.zip locally with zero network requests, keeps secrets out of localStorage by default, and re-imports old zips", async ({
	page,
}) => {
	const unexpectedRequests = [];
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

	// Default Chinese UI -> toggle English -> back to Chinese
	await expect(page.locator(".brandTitle")).toHaveText("Folio");
	await page.locator('[data-page-lang="en"]').click();
	await expect(page.locator("#downloadBtnText")).toHaveText("Download Folio.nnwtheme.zip");
	await page.locator('[data-page-lang="zh"]').click();
	await expect(page.locator("#downloadBtnText")).toHaveText("下载 Folio.nnwtheme.zip");

	// Pick DeepSeek preset, set Japanese target, English UI, causal diagram, API Key & Raindrop Token
	await page.locator('[data-provider="deepseek"]').click();
	await expect(page.locator("#endpointInput")).toHaveValue("https://api.deepseek.com");
	await expect(page.locator("#modelInput")).toHaveValue("deepseek-chat");

	await page.locator('[data-ui-lang="en"]').click();
	await page.locator('[data-target="日本語"]').click();
	await page.locator('[data-diagram="causal"]').click();
	await page.locator("#apiKeyInput").fill('sk-secret-"test"');
	await page.locator("#raindropInput").fill("rd-token-999");

	// Zero network requests before explicitly clicking Fetch Models or Download
	expect(unexpectedRequests).toEqual([]);

	// Trigger ZIP download locally
	const [download] = await Promise.all([
		page.waitForEvent("download"),
		page.locator("#downloadZipBtn").click(),
	]);
	expect(download.suggestedFilename()).toBe("Folio.nnwtheme.zip");
	expect(unexpectedRequests).toEqual([]);

	const tempDir = mkdtempSync(join(tmpdir(), "folio-cfg-test-"));
	try {
		const zipPath = join(tempDir, "Folio.nnwtheme.zip");
		await download.saveAs(zipPath);

		// Verify archive integrity with real unzip and check all 4 files
		execFileSync("unzip", ["-t", zipPath], { stdio: "pipe" });
		const extractDir = join(tempDir, "out");
		execFileSync("unzip", ["-q", zipPath, "-d", extractDir], { stdio: "pipe" });

		for (const identicalFile of ["Info.plist", "template.html", "template7.3.html"]) {
			expect(readFileSync(join(extractDir, "Folio.nnwtheme", identicalFile), "utf8")).toBe(
				readFileSync(resolve(root, "Folio.nnwtheme", identicalFile), "utf8"),
			);
		}
		const generatedCss = readFileSync(join(extractDir, "Folio.nnwtheme/stylesheet.css"), "utf8");
		expect(generatedCss).toContain('\t--calm-translate-endpoint: "https://api.deepseek.com";');
		expect(generatedCss).toContain('\t--calm-translate-key: "sk-secret-\\"test\\"";');
		expect(generatedCss).toContain('\t--calm-translate-model: "deepseek-chat";');
		expect(generatedCss).toContain('\t--calm-translate-target: "日本語";');
		expect(generatedCss).toContain('\t--calm-raindrop-token: "rd-token-999";');
		expect(generatedCss).toContain('\t--calm-diagram-style: "causal";');
		expect(generatedCss).toContain('\t--calm-ui-lang: "en";');

		// Offline single-file HTML export must strip secrets cleanly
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
