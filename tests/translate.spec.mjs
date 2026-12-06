import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

test.use({ locale: "zh-CN" });

const stylesheet = readFileSync("Folio.nnwtheme/stylesheet.css", "utf8");
const CONFIG_BLOCK = /\/\* ==== Folio 双语翻译配置：开始 ==== \*\/[\s\S]*?\/\* ==== Folio 双语翻译配置：结束 ==== \*\//;
const template = readFileSync("Folio.nnwtheme/template.html", "utf8");
const ARTICLE_URL = "https://reader.calm.test/article";
const API = "https://api.calm.test/v1";
const SETTINGS = { endpoint: API, apiKey: "sk-test", model: "test-model", target: "简体中文" };
const paragraph =
	"A calm reading surface gives the words enough room to establish their own rhythm without adding another layer of interface.";

const articleBody = `
	<p id="first">${paragraph}</p>
	<h2 id="heading">Reading with intention</h2>
	<ul><li id="outer">Outer item<ul><li id="inner">Inner item</li></ul></li></ul>
	<blockquote><p id="quoted">Quoted words stay quoted.</p></blockquote>
	<pre><code id="code">const answer = 42;</code></pre>
	<table><tr><td id="cell">Table cell</td></tr></table>
	<p id="chinese">这一段本来就是中文，不需要再翻译。</p>
	<p id="last">The last paragraph closes the article.</p>`;

function renderTemplate(source = template) {
	const values = {
		title: "A Field Guide to Quiet Reading",
		body: articleBody,
		text_size_class: "mediumText",
		feed_link_title: "Field Notes",
	};
	return source.replace(/\[\[([a-z_]+)\]\]/g, (_, key) => values[key] ?? "");
}

const page_html = (source, css = stylesheet) => `<!doctype html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>${css}</style></head>
<body>${renderTemplate(source)}</body>
</html>`;

const corsHeaders = {
	"Access-Control-Allow-Origin": "*",
	"Access-Control-Allow-Headers": "authorization, content-type",
	"Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

function segments(request) {
	const user = request.messages.find((message) => message.role === "user").content;
	return Array.from(user.matchAll(/<seg id="(\d+)">([\s\S]*?)<\/seg>/g), (match) => ({ id: match[1], text: match[2] }));
}

function translate(text) {
	return `译：${text}`;
}

// Split the reply into small deltas, so tags arrive in pieces the way real
// streams deliver them.
function sse(reply) {
	const events = [];
	for (let index = 0; index < reply.length; index += 5) {
		events.push(`data: ${JSON.stringify({ choices: [{ delta: { content: reply.slice(index, index + 5) } }] })}\n\n`);
	}
	return events.join("") + "data: [DONE]\n\n";
}

async function openArticle(page, { settings = SETTINGS, respond, models, source, css } = {}) {
	const requests = [];
	await page.route(ARTICLE_URL, (route) => route.fulfill({ contentType: "text/html; charset=utf-8", body: page_html(source, css) }));
	if (models) {
		await page.route(`${API}/models`, async (route) => {
			if (route.request().method() === "OPTIONS") {
				await route.fulfill({ status: 204, headers: corsHeaders });
				return;
			}
			requests.push({ models: true, headers: route.request().headers() });
			await route.fulfill({ status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" }, body: JSON.stringify(models) });
		});
	}
	await page.route(`${API}/chat/completions`, async (route) => {
		if (route.request().method() === "OPTIONS") {
			await route.fulfill({ status: 204, headers: corsHeaders });
			return;
		}
		const request = JSON.parse(route.request().postData());
		requests.push({ body: request, headers: route.request().headers() });
		await respond(route, request, requests.length);
	});
	if (settings) {
		await page.addInitScript((saved) => localStorage.setItem("calm.translate", JSON.stringify(saved)), settings);
	}
	await page.goto(ARTICLE_URL);
	return requests;
}

function streamTranslations(route, request, { skip = [] } = {}) {
	const parts = segments(request);
	const reply = parts.length
		? parts
				.filter((part) => !skip.includes(part.text))
				.map((part) => `<seg id="${part.id}">${translate(part.text)}</seg>`)
				.join("\n")
		: translate(request.messages.at(-1).content);
	return route.fulfill({ status: 200, headers: { ...corsHeaders, "Content-Type": "text/event-stream" }, body: sse(reply) });
}

const translationAfter = (page, id) => page.locator(`#${id} + .calmTranslation`);

test("@webkit streams a translation under each paragraph of the article", async ({ page }) => {
	await page.setViewportSize({ width: 1180, height: 800 });
	const requests = await openArticle(page, { respond: (route, request) => streamTranslations(route, request) });

	const start = page.locator("#calmTranslateStart");
	await expect(start).toHaveAttribute("aria-label", "双语对照");
	await start.click();
	await expect(page.locator("#calmTranslateStatus")).toHaveText("已翻译全文，共 7 段。");

	await expect(page.locator(".articleTitle h1 + .calmTranslation")).toHaveText("译：A Field Guide to Quiet Reading");
	await expect(translationAfter(page, "first")).toHaveText(`译：${paragraph}`);
	await expect(translationAfter(page, "heading")).toHaveText("译：Reading with intention");
	await expect(translationAfter(page, "quoted")).toHaveText("译：Quoted words stay quoted.");
	await expect(translationAfter(page, "last")).toHaveText("译：The last paragraph closes the article.");
	await expect(page.locator("#outer > .calmTranslation + ul")).toHaveCount(1);
	await expect(page.locator("#outer > .calmTranslation")).toHaveText("译：Outer item");
	await expect(page.locator("#inner > .calmTranslation")).toHaveText("译：Inner item");
	await expect(page.locator(".calmTranslation")).toHaveCount(7);
	await expect(page.locator("pre .calmTranslation, table .calmTranslation, #chinese + .calmTranslation")).toHaveCount(0);
	await expect(page.locator(".calmTranslation").first()).toHaveAttribute("lang", "zh-Hans");

	expect(requests.length).toBeGreaterThan(0);
	for (const { body, headers } of requests) {
		expect(headers.authorization).toBe("Bearer sk-test");
		expect(body.model).toBe("test-model");
		expect(body.stream).toBe(true);
		expect(body.messages[0].content).toContain("简体中文");
		expect(body.messages[0].content).toContain('Article title: "A Field Guide to Quiet Reading"');
	}
	const sent = requests.flatMap(({ body }) => segments(body).map((part) => part.text));
	expect(sent).not.toContain("const answer = 42;");
	expect(sent).not.toContain("Table cell");
	expect(sent.some((text) => text.includes("中文"))).toBe(false);

	await expect(start).toHaveAttribute("aria-label", "隐藏译文");
	await expect(start).toHaveClass(/is-on/);
	await start.click();
	await expect(translationAfter(page, "first")).toBeHidden();
	await expect(page.locator("#calmTranslateStatus")).toHaveText("已隐藏译文。");
	await expect(start).toHaveAttribute("aria-label", "显示译文");
	await expect(start).not.toHaveClass(/is-on/);
	await start.click();
	await expect(translationAfter(page, "first")).toBeVisible();
	await expect(start).toHaveAttribute("aria-label", "隐藏译文");
});

test("@webkit asks for settings first, then reports an API error without leaving partial text", async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await openArticle(page, {
		settings: null,
		respond: (route) =>
			route.fulfill({
				status: 401,
				headers: { ...corsHeaders, "Content-Type": "application/json" },
				body: JSON.stringify({ error: { message: "Incorrect API key provided" } }),
			}),
	});

	await page.locator("#calmTranslateStart").click();
	const panel = page.locator("#calmTranslatePanel");
	await expect(panel).toBeVisible();
	await expect(page.locator("#calmTranslateEndpoint")).toHaveValue("https://api.openai.com/v1");
	await expect(page.locator("#calmTranslateKey")).toBeFocused();
	await page.locator("#calmTranslateEndpoint").fill(`${API}/`);
	await page.locator("#calmTranslateKey").fill("sk-wrong");
	await page.locator("#calmTranslateModel").fill("test-model");
	await page.getByRole("button", { name: "应用" }).click();

	await expect(panel).toBeHidden();
	await expect(page.locator("#calmTranslateStatus")).toContainText("HTTP 401");
	await expect(page.locator("#calmTranslateStatus")).toContainText("Incorrect API key provided");
	await expect(page.locator("#calmTranslateStart")).toHaveAttribute("aria-label", "双语对照");
	await expect(page.locator(".calmTranslation")).toHaveCount(0);
	const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("calm.translate")));
	expect(saved).toEqual({ endpoint: `${API}/`, apiKey: "sk-wrong", model: "test-model", target: "简体中文", raindropToken: "", diagramStyle: "", uiLang: "" });

});

test("@webkit retries a paragraph that a batch reply skipped", async ({ page }) => {
	await page.setViewportSize({ width: 1180, height: 800 });
	const requests = await openArticle(page, {
		respond: (route, request) =>
			segments(request).length > 1
				? streamTranslations(route, request, { skip: ["Quoted words stay quoted."] })
				: route.fulfill({
						status: 200,
						headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
						body: sse("译：引文单独翻译。"),
					}),
	});

	await page.locator("#calmTranslateStart").click();
	await expect(page.locator("#calmTranslateStatus")).toHaveText("已翻译全文，共 7 段。");
	await expect(translationAfter(page, "quoted")).toHaveText("译：引文单独翻译。");
	expect(requests.some(({ body }) => segments(body).length === 1)).toBe(true);
});

test("@webkit stops a running translation and can continue later", async ({ page }) => {
	await page.setViewportSize({ width: 1180, height: 800 });
	let hold = true;
	const held = [];
	await openArticle(page, {
		respond: (route, request) => {
			if (hold) {
				held.push(route);
				return new Promise(() => {});
			}
			return streamTranslations(route, request);
		},
	});

	const start = page.locator("#calmTranslateStart");
	await start.click();
	await expect(start).toHaveAttribute("aria-label", "停止翻译");
	await expect(start).toHaveClass(/is-running/);
	await expect(page.locator("#calmTranslateStatus")).toHaveText("正在翻译 0/7 段 · 点此停止");
	await expect.poll(() => held.length).toBeGreaterThan(0);
	await start.click();
	await expect(page.locator("#calmTranslateStatus")).toHaveText("已停止，已翻译 0/7 段。");
	await expect(page.locator(".calmTranslation")).toHaveCount(0);
	await expect(start).toHaveAttribute("aria-label", "双语对照");
	await expect(start).not.toHaveClass(/is-running/);

	// The progress toast stops the run too, and is the only stop control in
	// view once the pill has scrolled away on narrow screens.
	await start.click();
	await expect(start).toHaveClass(/is-running/);
	await page.locator("#calmTranslateStatus").click();
	await expect(page.locator("#calmTranslateStatus")).toHaveText("已停止，已翻译 0/7 段。");
	await expect(start).not.toHaveClass(/is-running/);

	hold = false;
	await start.click();
	await expect(page.locator("#calmTranslateStatus")).toHaveText("已翻译全文，共 7 段。");
	await expect(page.locator(".calmTranslation")).toHaveCount(7);
	await page.locator("#calmTranslateStatus").click();
	await expect(page.locator("#calmTranslateStatus")).toBeHidden();
});

test("@webkit resumes a partially translated article directly from the stopped status toast", async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	let batchCount = 0;
	let holdSecond = true;
	await openArticle(page, {
		respond: (route, request) => {
			batchCount++;
			if (batchCount === 1) {
				const [first] = segments(request);
				return route.fulfill({
					status: 200,
					headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
					body: sse(`<seg id="${first.id}">${translate(first.text)}</seg>`),
				});
			}
			if (holdSecond) {
				return new Promise(() => {});
			}
			return streamTranslations(route, request);
		},
	});

	await page.locator("#calmTranslateStart").click();
	await expect(page.locator(".articleTitle h1 + .calmTranslation")).toHaveText("译：A Field Guide to Quiet Reading");
	await page.locator("#calmTranslateStatus").click();
	await expect(page.locator("#calmTranslateStatus")).toHaveText("已停止，已翻译 1/7 段 · 点此继续");

	holdSecond = false;
	await page.locator("#calmTranslateStatus").click();
	await expect(page.locator("#calmTranslateStatus")).toHaveText("已翻译全文，共 7 段。");
	await expect(page.locator(".calmTranslation")).toHaveCount(7);
});

test("@webkit reads a reply from an endpoint that ignores streaming", async ({ page }) => {
	await page.setViewportSize({ width: 1180, height: 800 });
	await openArticle(page, {
		respond: (route, request) => {
			const content = segments(request)
				.map((part) => `<seg id="${part.id}">${translate(part.text)}</seg>`)
				.join("\n");
			return route.fulfill({
				status: 200,
				headers: { ...corsHeaders, "Content-Type": "application/json" },
				body: JSON.stringify({ choices: [{ message: { content } }] }),
			});
		},
	});

	await page.locator("#calmTranslateStart").click();
	await expect(page.locator("#calmTranslateStatus")).toHaveText("已翻译全文，共 7 段。");
	await expect(translationAfter(page, "last")).toHaveText("译：The last paragraph closes the article.");
});

test("@webkit keeps finished paragraphs when the stream fails midway", async ({ page }) => {
	await page.setViewportSize({ width: 1180, height: 800 });
	await openArticle(page, {
		respond: (route, request) => {
			const [first, second] = segments(request);
			const partial = `<seg id="${first.id}">${translate(first.text)}</seg>\n<seg id="${second.id}">半段`;
			return route.fulfill({
				status: 200,
				headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
				body: sse(partial).replace("data: [DONE]\n\n", 'data: {"error":{"message":"Rate limit reached"}}\n\n'),
			});
		},
	});

	await page.locator("#calmTranslateStart").click();
	await expect(page.locator("#calmTranslateStatus")).toHaveText("翻译中断：接口返回错误，Rate limit reached。已翻译 1/7 段。");
	await expect(page.locator(".calmTranslation")).toHaveCount(1);
	await expect(page.locator(".articleTitle h1 + .calmTranslation")).toHaveText("译：A Field Guide to Quiet Reading");
	await expect(page.locator("#calmTranslateStart")).toHaveAttribute("aria-label", "继续翻译");
});

test("@webkit refuses an endpoint without http or https", async ({ page }) => {
	await page.setViewportSize({ width: 1180, height: 800 });
	const requests = await openArticle(page, { settings: null, respond: (route, request) => streamTranslations(route, request) });

	await page.locator("#calmTranslateSettings").click();
	await page.locator("#calmTranslateEndpoint").fill("api.calm.test/v1");
	await page.getByRole("button", { name: "应用" }).click();
	await expect(page.locator("#calmTranslateStatus")).toHaveText("接口地址要以 http:// 或 https:// 开头。");
	await expect(page.locator("#calmTranslatePanel")).toBeVisible();
	expect(await page.evaluate(() => localStorage.getItem("calm.translate"))).toBeNull();
	expect(requests).toHaveLength(0);

	await page.getByRole("button", { name: "取消" }).click();
	await expect(page.locator("#calmTranslatePanel")).toBeHidden();
	await expect(page.locator("#calmTranslateStatus")).toBeHidden();
	await expect(page.locator("#calmTranslateSettings")).toBeFocused();
});

test("@webkit keeps typed settings when 译 is clicked with the form open, and closes with Escape", async ({ page }) => {
	await page.setViewportSize({ width: 1180, height: 800 });
	await openArticle(page, { settings: null, respond: (route, request) => streamTranslations(route, request) });

	await page.locator("#calmTranslateStart").click();
	await page.locator("#calmTranslateEndpoint").fill(API);
	await page.locator("#calmTranslateStart").click();
	await expect(page.locator("#calmTranslateEndpoint")).toHaveValue(API);
	await expect(page.locator("#calmTranslateKey")).toBeFocused();
	await page.locator("#calmTranslateKey").fill("sk-test");
	await page.getByRole("button", { name: "应用" }).click();
	await expect(page.locator("#calmTranslateStatus")).toHaveText("已翻译全文，共 7 段。");

	// With every field filled, the form takes focus without raising a keyboard.
	await page.locator("#calmTranslateSettings").click();
	await expect(page.locator("#calmTranslatePanel")).toBeFocused();
	await page.keyboard.press("Escape");
	await expect(page.locator("#calmTranslatePanel")).toBeHidden();
	await expect(page.locator("#calmTranslateSettings")).toBeFocused();
});

test("@webkit translates again after the target language changes", async ({ page }) => {
	await page.setViewportSize({ width: 1180, height: 800 });
	const requests = await openArticle(page, { respond: (route, request) => streamTranslations(route, request) });
	const start = page.locator("#calmTranslateStart");

	await start.click();
	await expect(page.locator("#calmTranslateStatus")).toHaveText("已翻译全文，共 7 段。");
	await expect(start).toHaveAttribute("aria-label", "隐藏译文");

	await page.locator("#calmTranslateSettings").click();
	await page.locator("#calmTranslateTarget").fill("日本語");
	await page.getByRole("button", { name: "应用" }).click();
	await expect(start).toHaveAttribute("aria-label", "双语对照");
	const before = requests.length;
	await start.click();
	await expect(page.locator("#calmTranslateStatus")).toHaveText(/^已翻译全文，共 \d+ 段。$/);
	const later = requests.slice(before);
	expect(later.length).toBeGreaterThan(0);
	expect(later.every(({ body }) => body.messages[0].content.includes("日本語"))).toBe(true);
	// The Chinese paragraph now needs translating too, and outputs carry lang="ja" rather than Chinese.
	await expect(translationAfter(page, "chinese")).toHaveCount(1);
	await expect(page.locator('.calmTranslation[lang^="zh"]')).toHaveCount(0);
	await expect(page.locator('.calmTranslation[lang="ja"]')).toHaveCount(8);
});

test("@webkit ignores model reasoning and retries paragraphs a length limit cut off", async ({ page }) => {
	await page.setViewportSize({ width: 1180, height: 800 });
	const requests = await openArticle(page, {
		respond: (route, request) => {
			const parts = segments(request);
			if (parts.length === 1) {
				return streamTranslations(route, request);
			}
			const quoted = parts.map((part) => `<seg id="${part.id}">${part.text}</seg>`).join("");
			const closed = parts
				.slice(0, -1)
				.map((part) => `<seg id="${part.id}">${translate(part.text)}</seg>`)
				.join("\n");
			const last = parts.at(-1);
			const reply = `<think>The input is ${quoted}</think>${closed}\n<seg id="${last.id}">被截断的半句`;
			const body = sse(reply).replace(
				"data: [DONE]\n\n",
				`data: ${JSON.stringify({ choices: [{ delta: {}, finish_reason: "length" }] })}\n\ndata: [DONE]\n\n`,
			);
			return route.fulfill({ status: 200, headers: { ...corsHeaders, "Content-Type": "text/event-stream" }, body });
		},
	});

	await page.locator("#calmTranslateStart").click();
	await expect(page.locator("#calmTranslateStatus")).toHaveText("已翻译全文，共 7 段。");
	await expect(page.locator(".articleTitle h1 + .calmTranslation")).toHaveText("译：A Field Guide to Quiet Reading");
	await expect(translationAfter(page, "last")).toHaveText("译：The last paragraph closes the article.");
	await expect(page.locator(".calmTranslation", { hasText: "被截断" })).toHaveCount(0);
	expect(requests.filter(({ body }) => segments(body).length === 1)).toHaveLength(1);
});

test("@webkit fetches the model list and picks a model from it", async ({ page }) => {
	await page.setViewportSize({ width: 1180, height: 800 });
	const requests = await openArticle(page, {
		settings: null,
		models: { data: [{ id: "zeta" }, { id: "alpha-mini" }, { id: "alpha" }, { id: "alpha" }] },
		respond: (route, request) => streamTranslations(route, request),
	});

	await page.locator("#calmTranslateSettings").click();
	await expect(page.locator("#calmTranslateSettings")).toHaveAttribute("aria-expanded", "true");
	await page.locator("#calmTranslateEndpoint").fill(API);
	await page.locator("#calmTranslateKey").fill("sk-models");
	await page.locator("#calmTranslateRefresh").click();

	const model = page.locator("#calmTranslateModel");
	const options = page.locator("#calmTranslateModels [role=option]");
	await expect(model).toBeFocused();
	await expect(model).toHaveAttribute("aria-expanded", "true");
	await expect(options).toHaveText(["alpha", "alpha-mini", "zeta"]);
	await expect(page.locator("#calmTranslateModelHint")).toHaveText("共 3 个模型，可从列表选择，也可直接填写。");

	await model.fill("mini");
	await expect(options).toHaveText(["alpha-mini"]);
	await model.press("ArrowDown");
	await expect(options.first()).toHaveClass(/is-active/);
	await model.press("Enter");
	await expect(model).toHaveValue("alpha-mini");
	await expect(page.locator("#calmTranslateModels")).toBeHidden();
	await expect(page.locator("#calmTranslatePanel")).toBeVisible();

	await model.fill("");
	await expect(options).toHaveCount(3);
	await options.filter({ hasText: "zeta" }).click();
	await expect(model).toHaveValue("zeta");

	await page.getByRole("button", { name: "应用" }).click();
	await expect(page.locator("#calmTranslatePanel")).toBeHidden();
	await expect(page.locator("#calmTranslateStatus")).toHaveText("已应用，本次浏览有效。");
	const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("calm.translate")));
	expect(saved).toEqual({ endpoint: API, apiKey: "sk-models", model: "zeta", target: "简体中文", raindropToken: "", diagramStyle: "", uiLang: "" });
	const modelRequests = requests.filter((request) => request.models);
	expect(modelRequests.length).toBeGreaterThan(0);
	for (const { headers } of modelRequests) {
		expect(headers.authorization).toBe("Bearer sk-models");
	}

	await page.locator("#calmTranslateStart").click();
	await expect(page.locator("#calmTranslateStatus")).toHaveText("已翻译全文，共 7 段。");
	expect(requests.filter((request) => !request.models).every(({ body }) => body.model === "zeta")).toBe(true);
});

// What the reader pastes over the block at the top of stylesheet.css.
function withConfig(block) {
	expect(stylesheet).toMatch(CONFIG_BLOCK);
	return stylesheet.replace(CONFIG_BLOCK, () => block);
}

async function captureClipboard(page, { fail = false } = {}) {
	await page.addInitScript((fail) => {
		window.__copied = [];
		Object.defineProperty(navigator, "clipboard", {
			configurable: true,
			value: { writeText: (text) => (fail ? Promise.reject(new Error("denied")) : (window.__copied.push(text), Promise.resolve())) },
		});
		if (fail) {
			document.execCommand = () => false;
		}
	}, fail);
}

test("@webkit translates with settings from the top of stylesheet.css on every article", async ({ page }) => {
	await page.setViewportSize({ width: 1180, height: 800 });
	const css = withConfig(`:root {
	--calm-translate-endpoint: "${API}/";
	--calm-translate-key: "sk-theme";
	--calm-translate-model: 'theme-model';
	--calm-translate-target: "简体中文";
}`);
	const requests = await openArticle(page, { settings: null, css, respond: (route, request) => streamTranslations(route, request) });
	// Each article opens with fresh web storage, the way NetNewsWire loads it.
	for (let visit = 0; visit < 2; visit++) {
		if (visit) {
			await page.evaluate(() => localStorage.clear());
			await page.reload();
		}
		await page.locator("#calmTranslateStart").click();
		await expect(page.locator("#calmTranslatePanel")).toBeHidden();
		await expect(page.locator("#calmTranslateStatus")).toHaveText("已翻译全文，共 7 段。");
	}
	expect(requests.length).toBeGreaterThan(0);
	for (const { body, headers } of requests) {
		expect(headers.authorization).toBe("Bearer sk-theme");
		expect(body.model).toBe("theme-model");
	}

	await page.locator("#calmTranslateSettings").click();
	await expect(page.locator("#calmTranslateEndpoint")).toHaveValue(`${API}/`);
	await expect(page.locator("#calmTranslateKey")).toHaveValue("sk-theme");
	await expect(page.locator("#calmTranslateModel")).toHaveValue("theme-model");
	await expect(page.locator("#calmTranslateNote")).toContainText("当前默认使用 stylesheet.css 里的配置");
	await page.mouse.click(400, 600);
	await expect(page.locator("#calmTranslatePanel")).toBeHidden();
});

test("@webkit copies settings as a block that replaces the one in stylesheet.css", async ({ page }) => {
	await page.setViewportSize({ width: 1180, height: 800 });
	await captureClipboard(page);
	await openArticle(page, { settings: null, respond: (route, request) => streamTranslations(route, request) });
	const copied = () => page.evaluate(() => window.__copied.at(-1));

	// Empty fields give back the block the theme ships with.
	await page.locator("#calmTranslateSettings").click();
	for (const id of ["Endpoint", "Key", "Model", "Target"]) {
		await page.locator(`#calmTranslate${id}`).fill("");
	}
	await page.locator("#calmRaindropToken").fill("");
	await page.locator("#calmTranslateCopy").click();
	await expect.poll(copied).toBe(stylesheet.match(CONFIG_BLOCK)[0]);
	await expect(page.locator("#calmTranslateStatus")).toHaveText("已复制。粘贴到 stylesheet.css 开头，替换原来的配置段。");

	await page.locator("#calmTranslateEndpoint").fill("ftp://api.calm.test");
	await page.locator("#calmTranslateCopy").click();
	await expect(page.locator("#calmTranslateStatus")).toHaveText("接口地址要以 http:// 或 https:// 开头。");
	await expect(page.locator("#calmTranslateEndpoint")).toBeFocused();

	// A key with quotes and backslashes survives the round trip.
	const key = 'sk-"odd"\\key';
	await page.locator("#calmTranslateEndpoint").fill(API);
	await page.locator("#calmTranslateKey").fill(key);
	await page.locator("#calmTranslateModel").fill("pasted-model");
	await page.locator("#calmTranslateTarget").fill("简体中文");
	await page.locator("#calmRaindropToken").fill("rd-copy");
	await page.locator("#calmDiagramStyle").selectOption("causal");
	await page.locator("#calmUiLang").selectOption("en");
	await page.locator("#calmTranslateCopy").click();
	await expect(page.locator("#calmTranslateStatus")).toHaveText("Copied. Paste at the top of stylesheet.css to replace the config block.");
	// Copying does not apply the settings to this visit.
	expect(await page.evaluate(() => localStorage.getItem("calm.translate"))).toBeNull();
	const block = await copied();
	expect(block).toContain('--calm-translate-key: "sk-\\"odd\\"\\\\key";');
	expect(block).toContain('--calm-raindrop-token: "rd-copy";');
	expect(block).toContain('--calm-diagram-style: "causal";');
	expect(block).toContain('--calm-ui-lang: "en";');

	const pasted = await page.context().newPage();
	const requests = await openArticle(pasted, { settings: null, css: withConfig(block), respond: (route, request) => streamTranslations(route, request) });
	await expect(pasted.locator("#calmTranslateStart")).toHaveAttribute("aria-label", "Bilingual");
	await pasted.locator("#calmTranslateStart").click();
	await expect(pasted.locator("#calmTranslateStatus")).toHaveText("Translated all 7 paragraphs.");
	for (const { body, headers } of requests) {
		expect(headers.authorization).toBe(`Bearer ${key}`);
		expect(body.model).toBe("pasted-model");
	}
});

test("@webkit shows the settings block to copy by hand when the clipboard refuses", async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await captureClipboard(page, { fail: true });
	await openArticle(page, { respond: (route, request) => streamTranslations(route, request) });

	await page.locator("#calmTranslateSettingsFooter").click();
	await page.locator("#calmTranslateCopy").click();
	const output = page.locator("#calmTranslateConfig");
	await expect(output).toBeVisible();
	await expect(output).toBeFocused();
	await expect(page.locator("#calmTranslateStatus")).toHaveText("没能自动复制，请手动复制下面选中的文字。");
	const value = await output.inputValue();
	expect(value).toMatch(CONFIG_BLOCK);
	expect(value).toContain('--calm-translate-key: "sk-test";');
	expect(await output.evaluate((area) => area.selectionEnd - area.selectionStart)).toBe(value.length);
	const box = await page.locator("#calmTranslatePanel").boundingBox();
	expect(box.x).toBeGreaterThanOrEqual(0);
	expect(box.x + box.width).toBeLessThanOrEqual(390);

	await page.getByRole("button", { name: "取消" }).click();
	await expect(page.locator("#calmTranslateSettingsFooter")).toBeFocused();
	await page.locator("#calmTranslateSettingsFooter").click();
	await expect(output).toBeHidden();
});

test("@webkit keeps the controls in the corner on wide screens and beside metadata on narrow screens", async ({ page }) => {
	await openArticle(page, { respond: (route, request) => streamTranslations(route, request) });
	await page.evaluate(() => {
		document.getElementById("bodyContainer").insertAdjacentHTML("beforeend", "<div style=\"height: 3000px\"></div>");
	});
	const controls = page.locator("#calmTranslate");

	await page.setViewportSize({ width: 1180, height: 800 });
	await expect(controls).toHaveCSS("position", "fixed");
	await expect(page.locator("#calmTranslateSettings")).toBeVisible();
	await expect(page.locator("#calmFooter")).toBeHidden();
	let box = await controls.boundingBox();
	const article = await page.locator("article").boundingBox();
	expect(1180 - (box.x + box.width)).toBeCloseTo(16, 0);
	expect(box.y).toBeCloseTo(16, 0);
	expect(box.x).toBeGreaterThan(article.x + article.width);
	await page.evaluate(() => window.scrollTo({ top: 1500, behavior: "instant" }));
	await expect.poll(async () => (await controls.boundingBox()).y).toBeCloseTo(16, 0);

	await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
	await page.setViewportSize({ width: 390, height: 844 });
	await expect(controls).not.toHaveCSS("position", "fixed");
	await expect(page.locator("#calmTranslateSettings")).toBeHidden();
	await expect(page.locator("#calmTranslateSettingsFooter")).toBeVisible();
	box = await controls.boundingBox();
	const title = await page.locator(".articleTitle h1").boundingBox();
	const meta = await page.locator(".articleMeta").boundingBox();
	// Title starts at the top; inline controls sit below the title, level with short metadata.
	expect(title.y).toBeLessThan(40);
	expect(box.y).toBeGreaterThanOrEqual(title.y + title.height);
	expect(Math.abs(box.y + box.height / 2 - (meta.y + meta.height / 2))).toBeLessThan(8);
	expect(box.x + box.width).toBeLessThanOrEqual(390);
	await page.evaluate(() => window.scrollTo({ top: 1500, behavior: "instant" }));
	await expect.poll(async () => (await controls.boundingBox()).y).toBeLessThan(0);

	// On narrow screens the status sits at the bottom of the window.
	await page.evaluate(() => {
		document.getElementById("calmTranslateStatus").textContent = "正在翻译 1/7 段 · 点此停止";
	});
	await page.waitForFunction(() => document.getAnimations().length === 0);
	const status = await page.locator("#calmTranslateStatus").boundingBox();
	expect(844 - (status.y + status.height)).toBeCloseTo(16, 0);
	expect(Math.abs(status.x + status.width / 2 - 195)).toBeLessThan(1);
	await page.evaluate(() => {
		document.getElementById("calmTranslateStatus").textContent = "";
	});

	// Opening settings from the footer opens a centered sheet inside the viewport without shifting the title.
	await page.locator("#calmTranslateSettingsFooter").scrollIntoViewIfNeeded();
	await page.locator("#calmTranslateSettingsFooter").click();
	await page.waitForFunction(() => document.getAnimations().length === 0);
	const panel = await page.locator("#calmTranslatePanel").boundingBox();
	expect(panel.x).toBeGreaterThanOrEqual(0);
	expect(panel.x + panel.width).toBeLessThanOrEqual(390);
	expect(panel.y).toBeGreaterThanOrEqual(0);
	expect(panel.y + panel.height).toBeLessThanOrEqual(844);
	// Tapping the backdrop closes the sheet.
	await page.mouse.click(10, 10);
	await expect(page.locator("#calmTranslatePanel")).toBeHidden();
	await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
	expect(await page.locator(".articleTitle h1").boundingBox()).toEqual(title);
});

test.describe("on touch screens", () => {
	test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

	test("@webkit gives every control a 44px target", async ({ page }) => {
		await openArticle(page, { settings: { ...SETTINGS, raindropToken: "rd-touch" }, respond: (route, request) => streamTranslations(route, request) });
		expect(await page.evaluate(() => matchMedia("(any-pointer: coarse)").matches)).toBe(true);
		for (const id of ["#calmTranslateStart", "#calmHighlightLoad"]) {
			const box = await page.locator(id).boundingBox();
			expect(Math.round(box.width)).toBeGreaterThanOrEqual(44);
			expect(Math.round(box.height)).toBeGreaterThanOrEqual(44);
		}
		const titleBox = await page.locator(".articleTitle a").boundingBox();
		const startBox = await page.locator("#calmTranslateStart").boundingBox();
		expect(startBox.y).toBeGreaterThanOrEqual(titleBox.y + titleBox.height);

		const footerSettings = page.locator("#calmTranslateSettingsFooter");
		const footerBox = await footerSettings.boundingBox();
		expect(Math.round(footerBox.height)).toBeGreaterThanOrEqual(44);
		await footerSettings.tap();
		for (const selector of ["#calmTranslateEndpoint", "#calmTranslateModel", "#calmTranslateCopy", "#calmTranslateCancel", ".calmTranslateActions .is-primary"]) {
			// Mobile emulation can report 44px as 43.99997.
			expect(Math.round((await page.locator(selector).boundingBox()).height)).toBeGreaterThanOrEqual(44);
		}
	});

	test("@webkit wraps mobile controls cleanly beneath rich metadata without squeezing or leading middots", async ({ page }) => {
		const richMetaSource = template
			.replace("[[title]]", "复活 ABC 输入法")
			.replace("[[byline]]", "云风")
			.replace("[[date_medium]]", "Nov 9, 2026")
			.replace("[[feed_link_title]]", "云风的 BLOG")
			.replace("[[body]]", `<p>${"这是一段足够长的中文技术文章内容用于显示阅读时长并触发速览按钮。".repeat(45)}</p><p>${"This English commentary paragraph ensures the translate icon is also shown alongside summary and highlighter controls on narrow mobile viewports. ".repeat(4)}</p>`);
		await openArticle(page, {
			source: richMetaSource,
			settings: { ...SETTINGS, raindropToken: "rd-touch" },
			respond: (route, request) => streamTranslations(route, request),
		});

		const metaBox = await page.locator(".articleMeta").boundingBox();
		const controlsBox = await page.locator("#calmTranslate").boundingBox();
		const metaItems = await page.locator(".articleMeta > span:not([hidden])").evaluateAll((els) =>
			els.map((el) => ({ text: el.textContent.trim(), top: Math.round(el.getBoundingClientRect().top), lineStart: el.classList.contains("is-line-start") })),
		);

		// Metadata gets full column width on a single clean line; controls drop cleanly underneath, flush left.
		expect(new Set(metaItems.map((i) => i.top)).size).toBe(1);
		expect(controlsBox.y).toBeGreaterThanOrEqual(metaBox.y + metaBox.height - 2);
		expect(Math.abs(controlsBox.x - metaBox.x)).toBeLessThan(12);

		// Even when metadata itself exceeds 100% width and wraps, the wrapped line suppresses its leading middot.
		await page.evaluate(() => {
			document.querySelector(".feedName").textContent = "一个非常非常长的中文专栏出版物名称用来触发换行";
			window.dispatchEvent(new Event("resize"));
		});
		await expect.poll(async () => page.locator(".articleMeta > span.is-line-start").count()).toBeGreaterThanOrEqual(1);
	});
});

test("@webkit hides 译 on pure-Chinese articles, estimates CJK reading time, and toggles translation-only mode with shortcuts", async ({ page }) => {
	await page.setViewportSize({ width: 1180, height: 800 });
	const zhParagraph = "高效电商智能体架构设计需要平衡延迟与准确率，同时通过结构化评估持续迭代。".repeat(50);
	const zhSource = template
		.replace("[[title]]", "复活 ABC 输入法")
		.replace("[[body]]", `<h2>Windows IME</h2><p id="zh">${zhParagraph}</p>`);
	await openArticle(page, { source: zhSource, respond: (route, request) => streamTranslations(route, request) });

	// Predominantly Chinese tech posts with scattered English headings keep Translate hidden.
	await expect(page.locator("#calmTranslateStart")).toBeHidden();
	await expect(page.locator("#calmTranslateStart svg")).toHaveCount(1);
	await expect(page.locator("#calmTranslateOnly svg")).toHaveCount(1);
	await expect(page.locator("#calmSummaryToggle svg")).toHaveCount(1);
	await expect(page.locator("#readingTime")).toBeVisible();
	await expect(page.locator("#readingTime")).toHaveText("5 min");
	await expect(page.locator("#bodyContainer")).toHaveClass(/is-cjk/);

	await page.locator("#calmTranslateSettings").click();
	await page.locator("#calmTranslateTarget").fill("English");
	await page.getByRole("button", { name: "应用" }).click();
	await expect(page.locator("#calmTranslateStart")).toBeVisible();

	// Switch to an English article to test Shift+T, Shift+O, and translation-only mode.
	await openArticle(page, { respond: (route, request) => streamTranslations(route, request) });
	await expect(page.locator("#calmTranslateOnly")).toBeHidden();
	await page.keyboard.press("Shift+T");
	await expect(page.locator("#calmTranslateStatus")).toHaveText("已翻译全文，共 7 段。");
	await expect(page.locator("#calmTranslateOnly")).toBeVisible();

	await page.keyboard.press("Shift+O");
	await expect(page.locator("html")).toHaveClass(/calmTranslationOnly/);
	await expect(page.locator("#first")).toBeHidden();
	await expect(translationAfter(page, "first")).toBeVisible();
	await expect(page.locator("#code")).toBeVisible();
	await expect(page.locator("#chinese")).toBeVisible();

	// Tapping a translation in translation-only mode peeks its original paragraph in place, then collapses on second tap.
	await translationAfter(page, "first").click();
	await expect(page.locator("#first")).toBeVisible();
	await expect(page.locator("#first")).toHaveClass(/is-peeking/);
	await translationAfter(page, "first").click();
	await expect(page.locator("#first")).toBeHidden();

	await page.locator("#calmTranslateOnly").click();
	await expect(page.locator("html")).not.toHaveClass(/calmTranslationOnly/);
	await expect(page.locator("#first")).toBeVisible();

	await page.keyboard.press("Shift+T");
	await expect(page.locator("#calmTranslateOnly")).toBeHidden();
	await expect(translationAfter(page, "first")).toBeHidden();
});

test("@webkit streams an AI quick summary card on long articles and toggles it with Shift+S", async ({ page }) => {
	await page.setViewportSize({ width: 1180, height: 800 });
	// Short article keeps 摘 hidden.
	await openArticle(page, { respond: (route, request) => streamTranslations(route, request) });
	await expect(page.locator("#calmSummaryToggle")).toBeHidden();

	// Long Chinese article hides 译 but surfaces 摘 and streams a bulleted summary card.
	const longZh = "高效电商智能体架构设计需要平衡延迟与准确率，同时通过结构化评估持续迭代。".repeat(20);
	const longSource = template
		.replace("[[title]]", "高效电商智能体解剖指南")
		.replace("[[body]]", `<p id="long">${longZh}</p>`);
	let summaryCalls = 0;
	let summaryUserPrompt = "";
	await openArticle(page, {
		source: longSource,
		respond: async (route, request) => {
			summaryCalls++;
			summaryUserPrompt = request.messages[1].content;
			const body = [
				`data: ${JSON.stringify({ choices: [{ delta: { content: "<think>brief thought</think>核心结论：控制延迟与评估闭环决定智能体体验。\n- 优先拆解工具调用路径 [P1]\n" } }] })}`,
				`data: ${JSON.stringify({ choices: [{ delta: { content: "- 用真实任务集做持续回归评测" } }] })}`,
				"data: [DONE]",
				"",
			].join("\n\n");
			await route.fulfill({
				status: 200,
				headers: { "Access-Control-Allow-Origin": "*", "Content-Type": "text/event-stream" },
				body,
			});
		},
	});

	await expect(page.locator("#calmTranslateStart")).toBeHidden();
	await expect(page.locator("#calmSummaryToggle")).toBeVisible();

	await page.keyboard.press("Shift+S");
	const card = page.locator(".calmSummary");
	await expect(card).toBeVisible();
	await expect(card.locator(".calmSummaryLead")).toHaveText("核心结论：控制延迟与评估闭环决定智能体体验。");
	await expect(card.locator(".calmSummaryList li").first()).toContainText("优先拆解工具调用路径");
	await expect(card.locator(".calmSummaryList li").nth(1)).toHaveText("用真实任务集做持续回归评测");
	await expect(card.locator(".calmCite")).toHaveText(["1"]);
	expect(summaryUserPrompt).toContain("[P1]");
	await expect(page.locator("#calmSummaryToggle")).toHaveClass(/is-on/);
	expect(summaryCalls).toBe(1);

	// Clicking a [1] citation pill jumps directly to the cited paragraph and flashes it.
	await card.locator('.calmCite[data-cite="1"]').click();
	await expect(page.locator("#long")).toHaveClass(/calmCiteTarget/);

	// Collapsing and reopening reuses the generated summary without re-fetching.
	await card.getByRole("button", { name: "收起" }).click();
	await expect(card).toBeHidden();
	await page.locator("#calmSummaryToggle").click();
	await expect(card).toBeVisible();
	expect(summaryCalls).toBe(1);

	// Clicking 结构图 inside the summary card opens the article-wide diagram even with zero highlights.
	await page.evaluate(() => {
		window.pele = { render: () => ({ type: "flowchart", svg: '<svg class="pele"><text>ARTICLE</text></svg>' }) };
	});
	await card.getByRole("button", { name: "结构图" }).click();
	await expect(page.locator(".calmDiagramModal")).toBeVisible();
});

test("@webkit switches UI between Chinese and English and offers one-tap Chinese/Japanese/English target presets", async ({ page }) => {
	await page.setViewportSize({ width: 1180, height: 800 });
	const requests = await openArticle(page, {
		settings: { ...SETTINGS, raindropToken: "rd-test" },
		respond: (route, request) => streamTranslations(route, request),
	});

	// Opening settings highlights the matching 中文 preset chip; selecting English live-previews and reverts on Cancel.
	await page.locator("#calmTranslateSettings").click();
	await expect(page.locator('#calmTargetPresets [data-target="简体中文"]')).toHaveAttribute("aria-pressed", "true");
	await page.locator("#calmUiLang").selectOption("en");
	await expect(page.locator(".calmTranslatePanelTitle")).toHaveText("Settings");
	await expect(page.locator("#calmTranslateCancel")).toHaveText("Cancel");
	await page.locator("#calmTranslateCancel").click();
	await expect(page.locator("#calmTranslateStart")).toHaveAttribute("aria-label", "双语对照");

	// Switching UI to English and picking the 日本語 preset applies immediately across toolbar, diagram, and translation.
	await page.locator("#calmTranslateSettings").click();
	await page.locator("#calmUiLang").selectOption("en");
	await page.locator('#calmTargetPresets [data-target="日本語"]').click();
	await expect(page.locator("#calmTranslateTarget")).toHaveValue("日本語");
	await expect(page.locator('#calmTargetPresets [data-target="日本語"]')).toHaveAttribute("aria-pressed", "true");
	await page.getByRole("button", { name: "Apply" }).click();

	await expect(page.locator("#calmTranslateStatus")).toHaveText("Applied for this visit.");
	await expect(page.locator("#calmTranslateStart")).toHaveAttribute("aria-label", "Bilingual");
	await expect(page.locator("#calmHighlightLoad")).toHaveAttribute("aria-label", "Load Raindrop highlights");
	await expect(page.locator("#calmTranslateSettings")).toHaveAttribute("aria-label", "Settings");

	// Diagram Studio and Lightbox labels also switch to English.
	await expect(page.locator(".calmDiagramTitle")).toHaveText("Diagram");
	await expect(page.locator(".calmDiagramSave")).toHaveText("Copy Note");
	await expect(page.locator('.calmDiagramStyles [data-style="causal"]')).toHaveText("Causal");
	await expect(page.locator(".calmDiagramAskSubmit")).toHaveText("Ask");
	await expect(page.locator('.calmLightbox [data-action="paper"]')).toHaveText("Paper bg");

	// Translating with 日本語 preset tags output lang="ja" and translates both English and Chinese paragraphs.
	await page.locator("#calmTranslateStart").click();
	await expect(page.locator("#calmTranslateStatus")).toHaveText("Translated all 8 paragraphs.");
	await expect(page.locator('.calmTranslation[lang="ja"]')).toHaveCount(8);
	expect(requests.every(({ body }) => body.messages[0].content.includes("日本語"))).toBe(true);

	// A predominantly Japanese article hides Translate when target is 日本語, and shows it when target switches to 中文.
	const jpArticle = `<!doctype html><html><head><meta charset="utf-8"><style>${stylesheet}</style></head><body>${template.replace(/\[\[([a-z_]+)\]\]/g, (_, k) => ({
		title: "静かな読書体験を設計するための原則",
		body: `<p>${"静かな読書体験を設計するとき、余白と行間は最も大切な要素です。読みやすい文章構成と自然なタイポグラフィが集中力を保ちます。".repeat(3)}</p>`,
		text_size_class: "mediumText",
	}[k] ?? ""))}</body></html>`;
	const jpPage = await page.context().newPage();
	await jpPage.setViewportSize({ width: 1180, height: 800 });
	await jpPage.route(ARTICLE_URL, (route) => route.fulfill({ contentType: "text/html; charset=utf-8", body: jpArticle }));
	await jpPage.addInitScript((s) => localStorage.setItem("calm.translate", JSON.stringify(s)), { ...SETTINGS, target: "日本語", uiLang: "en" });
	await jpPage.goto(ARTICLE_URL);
	await expect(jpPage.locator("#calmTranslateStart")).toBeHidden();
	await jpPage.locator("#calmTranslateSettings").click();
	await jpPage.locator('#calmTargetPresets [data-target="简体中文"]').click();
	await jpPage.getByRole("button", { name: "Apply" }).click();
	await expect(jpPage.locator("#calmTranslateStart")).toBeVisible();
	await jpPage.close();

	// Unconfigured fresh install on an English system defaults to English UI and links to the Web Configurator.
	const enCtx = await page.context().browser().newContext({ locale: "en-US", viewport: { width: 1180, height: 800 } });
	const enPage = await enCtx.newPage();
	await enPage.route(ARTICLE_URL, (route) => route.fulfill({ contentType: "text/html; charset=utf-8", body: page_html() }));
	await enPage.goto(ARTICLE_URL);
	await expect(enPage.locator("#calmTranslateSettings")).toHaveAttribute("aria-label", "Settings");
	await enPage.locator("#calmTranslateSettings").click();
	await expect(enPage.locator(".calmTranslatePanelTitle")).toHaveText("Settings");
	await expect(enPage.locator(".calmTranslateWebLink a")).toHaveAttribute("href", "https://zengkaimin.github.io/folio-nnwtheme/");
	await enCtx.close();
});

test("@webkit routes configured readers to safe clipboard upgrade on update notice instead of overwriting stylesheet.css", async ({
	page,
}) => {
	const longBody = Array.from(
		{ length: 28 },
		() => "<p>A calm reading surface gives the words enough room to establish their own rhythm without adding noise.</p>",
	).join("");
	const updatePayload = JSON.stringify({
		version: "9.9.9",
		build: 99,
		released: new Date().toISOString(),
	});

	const longTemplate = template.replace("[[body]]", longBody);
	const configuredCss = stylesheet
		.replace('--calm-translate-endpoint: "";', '--calm-translate-endpoint: "https://api.deepseek.com";')
		.replace('--calm-translate-key: "";', '--calm-translate-key: "sk-keep-me";')
		.replace('--calm-translate-model: "";', '--calm-translate-model: "deepseek-chat";')
		.replace('--calm-raindrop-token: "";', '--calm-raindrop-token: "rd-keep-me";');

	// 1. Unconfigured install keeps direct netnewswire:// 1-tap update link
	await page.route("**/*", async (route) => {
		const url = route.request().url();
		if (url === ARTICLE_URL) {
			await route.fulfill({ contentType: "text/html; charset=utf-8", body: page_html(longTemplate) });
			return;
		}
		if (url.endsWith("/updates.json")) {
			await route.fulfill({ contentType: "application/json", body: updatePayload });
			return;
		}
		await route.abort();
	});
	await page.goto(ARTICLE_URL);
	await expect(page.locator("#calmUpdate")).toBeVisible();
	await expect(page.locator("#calmUpdate a")).toHaveAttribute("href", /^netnewswire:\/\/theme\/add\?url=/);
	await expect(page.locator("#calmUpdate a")).not.toHaveAttribute("data-safe-upgrade", "true");

	// 2. Configured install swaps update link to Setup Hub #upgrade and copies current config on click
	const configuredCtx = await page.context().browser().newContext({ locale: "zh-CN", viewport: { width: 1180, height: 800 } });
	const configuredPage = await configuredCtx.newPage();
	await configuredPage.addInitScript(() => {
		window.__copied = "";
		Object.defineProperty(navigator, "clipboard", {
			configurable: true,
			value: {
				writeText: async (text) => {
					window.__copied = String(text);
				},
			},
		});
	});
	await configuredPage.route("**/*", async (route) => {
		const url = route.request().url();
		if (url === ARTICLE_URL) {
			await route.fulfill({
				contentType: "text/html; charset=utf-8",
				body: page_html(longTemplate, configuredCss),
			});
			return;
		}
		if (url.endsWith("/updates.json")) {
			await route.fulfill({ contentType: "application/json", body: updatePayload });
			return;
		}
		await route.abort();
	});
	await configuredPage.goto(ARTICLE_URL);
	await expect(configuredPage.locator("#calmUpdate")).toBeVisible();
	const safeLink = configuredPage.locator("#calmUpdate a");
	await expect(safeLink).toHaveAttribute("href", "https://zengkaimin.github.io/folio-nnwtheme/#upgrade");
	await expect(safeLink).toHaveAttribute("data-safe-upgrade", "true");
	await expect(safeLink).toHaveText("复制配置并保留升级 ↗");
	await safeLink.evaluate((el) => el.addEventListener("click", (e) => e.preventDefault()));
	await safeLink.click();
	const copiedBlock = await configuredPage.evaluate(() => window.__copied);
	expect(copiedBlock).toContain("/* ==== Folio 双语翻译配置：开始 ==== */");
	expect(copiedBlock).toContain('--calm-translate-key: "sk-keep-me";');
	expect(copiedBlock).toContain('--calm-raindrop-token: "rd-keep-me";');
	await configuredCtx.close();
});
