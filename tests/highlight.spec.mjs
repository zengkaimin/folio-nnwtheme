import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

test.use({ locale: "zh-CN" });

const stylesheet = readFileSync("Folio.nnwtheme/stylesheet.css", "utf8");
const template = readFileSync("Folio.nnwtheme/template.html", "utf8");
const ARTICLE_URL = "https://reader.calm.test/article";
const LINK = "https://news.calm.test/quiet-reading";
const TITLE = "A Field Guide to Quiet Reading";
const RAINDROP = "https://api.raindrop.io/rest/v1";
const CHAT = "https://api.calm.test/v1/chat/completions";
const first = "A calm reading surface gives the words enough room to establish their own rhythm.";
const second = "Highlights stay with the article in Raindrop.";
const chinese = "这一段是中文，用来测试中文高亮。";
const articleBody = `<p id="first">${first}</p>\n<p id="second">${second}</p>\n<p id="chinese">${chinese}</p>`;

const cors = {
	"Access-Control-Allow-Origin": "*",
	"Access-Control-Allow-Headers": "authorization, content-type",
	"Access-Control-Allow-Methods": "GET, PUT, POST, OPTIONS",
};

function pageHtml(css = stylesheet) {
	const values = { title: TITLE, body: articleBody, preferred_link: LINK, text_size_class: "mediumText", feed_link_title: "Field Notes" };
	return `<!doctype html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>${css}</style></head>
<body>${template.replace(/\[\[([a-z_]+)\]\]/g, (_, key) => values[key] ?? "")}</body>
</html>`;
}

// An in-memory Raindrop that follows the documented highlight semantics:
// no _id adds, an _id updates, and an _id with empty text removes.
async function mockRaindrop(page, { bookmarks = [], fail = () => false, hold = () => null } = {}) {
	const store = { bookmarks: structuredClone(bookmarks), requests: [], nextId: 900, nextHighlight: 1 };
	const apply = (item, changes = []) => {
		for (const change of changes) {
			if (!change._id) {
				item.highlights.push({ _id: `h${store.nextHighlight++}`, text: change.text, color: change.color || "yellow", note: change.note || "" });
				continue;
			}
			const index = item.highlights.findIndex((highlight) => highlight._id === change._id);
			if (change.text === "") {
				item.highlights.splice(index, 1);
			} else {
				Object.assign(item.highlights[index], change);
			}
		}
	};
	await page.route(`${RAINDROP}/**`, async (route) => {
		const request = route.request();
		if (request.method() === "OPTIONS") {
			await route.fulfill({ status: 204, headers: cors });
			return;
		}
		const path = new URL(request.url()).pathname.replace("/rest/v1", "");
		const body = request.postData() ? JSON.parse(request.postData()) : null;
		store.requests.push({ method: request.method(), path, body, authorization: request.headers().authorization });
		const reply = (status, json) =>
			route.fulfill({ status, headers: { ...cors, "Content-Type": "application/json" }, body: JSON.stringify(json) });
		await hold(request.method(), path);
		if (fail(request.method(), path)) {
			await reply(500, { result: false, errorMessage: "Server is busy" });
			return;
		}
		if (path === "/import/url/exists") {
			const ids = store.bookmarks.filter((item) => body.urls.includes(item.link)).map((item) => item._id);
			await reply(200, { result: ids.length > 0, ids });
			return;
		}
		const match = path.match(/^\/raindrop(?:\/(\d+))?$/);
		if (match && request.method() === "POST") {
			const item = { _id: store.nextId++, link: body.link, title: body.title, tags: body.tags, collection: body.collection, highlights: [] };
			apply(item, body.highlights);
			store.bookmarks.push(item);
			await reply(200, { result: true, item });
			return;
		}
		const item = match && store.bookmarks.find((bookmark) => bookmark._id === Number(match[1]));
		if (!item) {
			await reply(404, { result: false, errorMessage: "Not found" });
			return;
		}
		if (request.method() === "PUT") {
			apply(item, body.highlights);
		}
		await reply(200, { result: true, item });
	});
	return store;
}

async function openArticle(page, { token = "rd-test", css, translation = false } = {}) {
	await page.route(ARTICLE_URL, (route) => route.fulfill({ contentType: "text/html; charset=utf-8", body: pageHtml(css) }));
	if (translation) {
		await page.route(CHAT, async (route) => {
			if (route.request().method() === "OPTIONS") {
				await route.fulfill({ status: 204, headers: cors });
				return;
			}
			const user = JSON.parse(route.request().postData()).messages.find((message) => message.role === "user").content;
			const content = Array.from(user.matchAll(/<seg id="(\d+)">([\s\S]*?)<\/seg>/g), (part) => `<seg id="${part[1]}">译：${part[2]}</seg>`).join("\n");
			await route.fulfill({ status: 200, headers: { ...cors, "Content-Type": "application/json" }, body: JSON.stringify({ choices: [{ message: { content } }] }) });
		});
	}
	if (token !== null) {
		await page.addInitScript(
			(raindropToken) =>
				localStorage.setItem(
					"calm.translate",
					JSON.stringify({ endpoint: "https://api.calm.test/v1", apiKey: "sk-test", model: "test-model", target: "简体中文", raindropToken }),
				),
			token,
		);
	}
	await page.goto(ARTICLE_URL);
}

// Selects text the way a reader would, from one paragraph's text to another's.
async function select(page, fromId, fromText, toId = fromId, toText = fromText) {
	await page.evaluate(
		([fromId, fromText, toId, toText]) => {
			const find = (id, text, end) => {
				const walker = document.createTreeWalker(document.getElementById(id), NodeFilter.SHOW_TEXT);
				let node;
				while ((node = walker.nextNode())) {
					const index = node.nodeValue.indexOf(text);
					if (index > -1) {
						return [node, end ? index + text.length : index];
					}
				}
				throw new Error(`${text} not found in #${id}`);
			};
			const range = document.createRange();
			range.setStart(...find(fromId, fromText, false));
			range.setEnd(...find(toId, toText, true));
			const selection = getSelection();
			selection.removeAllRanges();
			selection.addRange(range);
		},
		[fromId, fromText, toId, toText],
	);
}

const bar = (page) => page.locator(".calmHighlightBar");
const saved = (store) => store.bookmarks.flatMap((item) => item.highlights);

test("@webkit highlights a selection, then recolors, notes, and deletes it in Raindrop", async ({ page }) => {
	await page.setViewportSize({ width: 1180, height: 800 });
	const store = await mockRaindrop(page);
	await openArticle(page);

	await select(page, "first", "enough room");
	await expect(bar(page)).toBeVisible();
	await expect(page.getByRole("button", { name: "删除高亮" })).toBeHidden();
	const selection = await page.evaluate(() => getSelection().getRangeAt(0).getBoundingClientRect().top);
	const above = await bar(page).boundingBox();
	expect(above.y + above.height).toBeLessThanOrEqual(selection);
	expect(store.requests).toHaveLength(0);

	await page.getByRole("button", { name: "黄色" }).click();
	const mark = page.locator("#first .calmHighlight");
	await expect(mark).toHaveText("enough room");
	await expect(mark).toHaveAttribute("data-color", "yellow");
	await expect(mark).not.toHaveClass(/is-pending/);
	expect(await page.evaluate(() => getSelection().isCollapsed)).toBe(true);
	const created = store.requests.find((request) => request.method === "POST" && request.path === "/raindrop");
	expect(created.body).toEqual({
		link: LINK,
		title: TITLE,
		tags: ["NetNewsWire"],
		collection: { $id: -1 },
		pleaseParse: {},
		highlights: [{ text: "enough room", color: "yellow", note: "" }],
	});
	expect(store.requests.every((request) => request.authorization === "Bearer rd-test")).toBe(true);
	await expect(page.getByRole("button", { name: "黄色" })).toHaveAttribute("aria-pressed", "true");

	await page.getByRole("button", { name: "蓝色" }).click();
	await expect(mark).toHaveAttribute("data-color", "blue");
	await expect.poll(() => saved(store)[0]?.color).toBe("blue");

	await page.getByRole("button", { name: "批注" }).click();
	const note = page.locator(".calmHighlightNote textarea");
	await expect(note).toBeFocused();
	await note.fill("值得再读");
	await note.press("ControlOrMeta+Enter");
	await expect(bar(page)).toBeHidden();
	await expect.poll(() => saved(store)[0]?.note).toBe("值得再读");
	await expect(mark).toHaveClass(/has-note/);
	await expect(mark).not.toHaveAttribute("title");
	await expect(page.locator(".calmMarginNote")).toHaveText("值得再读");

	await mark.click();
	await expect(bar(page)).toBeVisible();
	await expect(note).toHaveValue("值得再读");
	await expect(page.getByRole("button", { name: "蓝色" })).toHaveAttribute("aria-pressed", "true");
	await page.getByRole("button", { name: "删除高亮" }).click();
	await expect(page.locator(".calmHighlight")).toHaveCount(0);
	await expect.poll(() => saved(store).length).toBe(0);
	expect(store.requests.at(-1).body).toEqual({ highlights: [{ _id: "h1", text: "" }] });
	expect(await page.evaluate(() => [document.getElementById("first").childNodes.length, document.getElementById("first").textContent])).toEqual([1, first]);
	expect(store.requests.filter((request) => request.method === "POST" && request.path === "/raindrop")).toHaveLength(1);
});

test("@webkit loads saved highlights only when asked, and adds to the same bookmark", async ({ page }) => {
	await page.setViewportSize({ width: 1180, height: 800 });
	const store = await mockRaindrop(page, {
		bookmarks: [
			{
				_id: 42,
				link: LINK,
				title: TITLE,
				highlights: [
					{ _id: "s1", text: "gives the words", color: "green", note: "好句" },
					{ _id: "s2", text: "own rhythm.\n\nHighlights stay", color: "red", note: "" },
					{ _id: "s3", text: "Not in this article", color: "yellow", note: "" },
				],
			},
		],
	});
	await openArticle(page);
	await page.waitForTimeout(300);
	expect(store.requests).toHaveLength(0);
	await expect(page.locator(".calmHighlight")).toHaveCount(0);

	await page.locator("#calmHighlightLoad").click();
	await expect(page.locator("#calmHighlightStatus")).toHaveText("已载入 2 条高亮，1 条在正文里没找到。");
	const green = page.locator('#first .calmHighlight[data-color="green"]');
	await expect(green).toHaveText("gives the words");
	await expect(green).toHaveClass(/has-note/);
	await expect(page.locator('.calmHighlight[data-color="red"]')).toHaveText(["own rhythm.", "Highlights stay"]);

	await select(page, "chinese", "中文高亮");
	await page.getByRole("button", { name: "红色" }).click();
	await expect.poll(() => saved(store).length).toBe(4);
	expect(store.requests.some((request) => request.method === "POST" && request.path === "/raindrop")).toBe(false);
	expect(store.requests.at(-1)).toMatchObject({ method: "PUT", path: "/raindrop/42", body: { highlights: [{ text: "中文高亮", color: "red", note: "" }] } });
});

test("@webkit stays out of the way without a Raindrop token", async ({ page }) => {
	await page.setViewportSize({ width: 1180, height: 800 });
	const store = await mockRaindrop(page);
	await openArticle(page, { token: "" });
	await expect(page.locator("#calmHighlightLoad")).toBeHidden();
	await select(page, "first", "enough room");
	await page.waitForTimeout(400);
	await expect(bar(page)).toBeHidden();
	expect(store.requests).toHaveLength(0);
});

test("@webkit reads the Raindrop token from stylesheet.css", async ({ page }) => {
	await page.setViewportSize({ width: 1180, height: 800 });
	const store = await mockRaindrop(page);
	const css = stylesheet.replace('--calm-raindrop-token: "";', '--calm-raindrop-token: "rd-theme";');
	await openArticle(page, { token: null, css });
	await expect(page.locator("#calmHighlightLoad")).toBeVisible();
	await page.locator("#calmHighlightLoad").click();
	await expect(page.locator("#calmHighlightStatus")).toHaveText("这篇文章还没存进 Raindrop，划选文字高亮时会自动保存。");
	expect(store.requests[0].authorization).toBe("Bearer rd-theme");
	// A Raindrop token alone does not count as a translation setup.
	await page.locator("#calmTranslateStart").click();
	await expect(page.locator("#calmTranslatePanel")).toBeVisible();
});

test("@webkit keeps a highlight that failed to sync and retries it from the message", async ({ page }) => {
	await page.setViewportSize({ width: 1180, height: 800 });
	let failing = true;
	const store = await mockRaindrop(page, { fail: () => failing });
	await openArticle(page);

	await select(page, "second", "stay with the article");
	await page.getByRole("button", { name: "绿色" }).click();
	const status = page.locator("#calmHighlightStatus");
	await expect(status).toHaveText("高亮没同步到 Raindrop：Server is busy。点此重试");
	const mark = page.locator("#second .calmHighlight");
	await expect(mark).toHaveClass(/is-failed/);

	failing = false;
	await status.click();
	await expect(mark).not.toHaveClass(/is-failed/);
	await expect(mark).not.toHaveClass(/is-pending/);
	await expect(status).toBeHidden();
	expect(saved(store)).toEqual([{ _id: "h1", text: "stay with the article", color: "green", note: "" }]);
});

test("@webkit highlights only the original text when translations are showing", async ({ page }) => {
	await page.setViewportSize({ width: 1180, height: 800 });
	const store = await mockRaindrop(page);
	await openArticle(page, { translation: true });
	await page.locator("#calmTranslateStart").click();
	await expect(page.locator("#calmTranslateStatus")).toHaveText(/^已翻译全文/);

	await select(page, "first", "own rhythm.", "second", "Highlights");
	await page.getByRole("button", { name: "黄色" }).click();
	await expect(page.locator(".calmHighlight")).toHaveText(["own rhythm.", "Highlights"]);
	await expect(page.locator(".calmTranslation .calmHighlight")).toHaveCount(0);
	await expect.poll(() => saved(store)[0]?.text).toBe("own rhythm. Highlights");
	await expect(page.locator("#first + .calmTranslation")).toHaveText(`译：${first}`);

	await page.keyboard.press("Escape");
	await expect(bar(page)).toBeHidden();
	await page.evaluate(() => {
		const translation = document.querySelector("#second + .calmTranslation").firstChild;
		const range = document.createRange();
		range.setStart(translation, 0);
		range.setEnd(translation, 4);
		getSelection().removeAllRanges();
		getSelection().addRange(range);
	});
	await page.waitForTimeout(400);
	await expect(bar(page)).toBeHidden();
});

test.describe("on touch screens", () => {
	test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

	test("@webkit floats near the selection with safe clearance from the native menu, flipping above near bottom and hugging tapped highlights", async ({ page }) => {
		await mockRaindrop(page);
		await openArticle(page);
		await select(page, "first", "enough room");
		await expect(bar(page)).toBeVisible();
		await expect(bar(page)).toHaveCSS("position", "absolute");
		await expect(bar(page)).not.toHaveClass(/is-docked/);
		await page.waitForFunction(() => document.getAnimations().length === 0);
		const selection = await page.evaluate(() => getSelection().getRangeAt(0).getBoundingClientRect());
		const box = await bar(page).boundingBox();
		// Sits ~74px below the selection: clears iOS's ~62pt edit menu while staying close to the thumb.
		expect(box.y - selection.bottom).toBeCloseTo(74, 0);
		for (const button of await bar(page).locator("button:visible").all()) {
			const size = await button.boundingBox();
			expect(Math.round(size.width)).toBeGreaterThanOrEqual(44);
			expect(Math.round(size.height)).toBeGreaterThanOrEqual(44);
		}
		const load = await page.locator("#calmHighlightLoad").boundingBox();
		expect(Math.round(load.height)).toBeGreaterThanOrEqual(44);

		// Picking a color keeps the bar vertically stationary so a follow-up Note tap never misses.
		await page.getByRole("button", { name: "黄色" }).tap();
		await expect(page.locator("#first .calmHighlight")).toHaveCount(1);
		const afterColorBox = await bar(page).boundingBox();
		expect(Math.abs(afterColorBox.y - box.y)).toBeLessThanOrEqual(2);

		// Dismissing and tapping the existing highlight hugs it snugly (~14px) since no native menu appears.
		await page.locator("#second").tap();
		await expect(bar(page)).toBeHidden();
		await page.locator("#first .calmHighlight").tap();
		await expect(bar(page)).toBeVisible();
		await page.waitForFunction(() => document.getAnimations().length === 0);
		const markRect = await page.locator("#first .calmHighlight").boundingBox();
		const snugBox = await bar(page).boundingBox();
		const snugGap = snugBox.y < markRect.y
			? markRect.y - (snugBox.y + snugBox.height)
			: snugBox.y - (markRect.y + markRect.height);
		expect(snugGap).toBeCloseTo(14, 0);
		await page.locator("#second").tap();
		await expect(bar(page)).toBeHidden();

		// A selection near the bottom edge flips cleanly 74px ABOVE the selection (not flung to top bezel).
		await page.evaluate(() => {
			document.getElementById("first").insertAdjacentHTML("beforebegin", '<div style="height: 420px"></div>');
			getSelection().removeAllRanges();
		});
		await select(page, "chinese", "中文高亮");
		await expect(bar(page)).toBeVisible();
		await expect(bar(page)).not.toHaveClass(/is-docked/);
		await page.waitForFunction(() => document.getAnimations().length === 0);
		const bottomSelectionTop = await page.evaluate(() => getSelection().getRangeAt(0).getBoundingClientRect().top);
		const aboveBox = await bar(page).boundingBox();
		expect(Math.abs(bottomSelectionTop - (aboveBox.y + aboveBox.height) - 74)).toBeLessThanOrEqual(1);
	});

	test("@webkit falls back to an iOS-safe bottom dock only for viewport-filling selections", async ({ page }) => {
		await mockRaindrop(page);
		await page.addInitScript(() => {
			const orig = CSS.supports.bind(CSS);
			CSS.supports = (prop, val) => (prop === "-webkit-touch-callout" ? true : orig(prop, val));
		});
		await openArticle(page, {
			css: readFileSync("Folio.nnwtheme/stylesheet.css", "utf8").replaceAll(
				"@supports (-webkit-touch-callout: none)",
				"@supports (display: block)",
			),
		});
		await page.evaluate(() => {
			document.getElementById("first").insertAdjacentHTML("afterend", '<div style="height: 620px"></div>');
		});
		await select(page, "first", "A calm", "chinese", "中文高亮");
		await expect(bar(page)).toBeVisible();
		await expect(bar(page)).toHaveClass(/is-dock-bottom/);
		await page.waitForFunction(() => document.getAnimations().length === 0);
		const bottomBox = await bar(page).boundingBox();
		// Must clear iOS 26's bottom Liquid Glass toolbar (~77pt tall).
		expect(844 - (bottomBox.y + bottomBox.height)).toBeCloseTo(92, 0);
	});
});

test("@webkit marks each highlight beside the scroll bar and jumps to it", async ({ page }) => {
	await page.setViewportSize({ width: 1180, height: 600 });
	await mockRaindrop(page, {
		bookmarks: [
			{
				_id: 42,
				link: LINK,
				title: TITLE,
				highlights: [
					{ _id: "s1", text: "gives the words", color: "green", note: "好句" },
					{ _id: "s2", text: "中文高亮", color: "red", note: "" },
				],
			},
		],
	});
	await openArticle(page);
	await page.evaluate(() => document.getElementById("chinese").insertAdjacentHTML("beforebegin", '<div id="spacer" style="height: 2400px"></div>'));
	const map = page.locator(".calmHighlightMap");
	await expect(map).toBeHidden();

	await page.locator("#calmHighlightLoad").click();
	const ticks = map.locator(".calmHighlightTick");
	await expect(ticks).toHaveCount(2);
	await expect(ticks.nth(0)).toHaveAttribute("data-color", "green");
	await ticks.nth(0).hover();
	const card = page.locator(".calmNoteCard");
	await expect(card).toBeVisible();
	await expect(card.locator(".calmNoteQuote")).toHaveText("gives the words");
	await expect(card.locator(".calmNoteText")).toHaveText("好句");
	await expect(card.getByRole("button", { name: "编辑" })).toBeHidden();
	expect((await card.boundingBox()).x + (await card.boundingBox()).width).toBeLessThanOrEqual((await ticks.nth(0).boundingBox()).x);
	await expect(ticks.nth(1)).toHaveAttribute("data-color", "red");
	const first = await ticks.nth(0).boundingBox();
	const last = await ticks.nth(1).boundingBox();
	expect(first.y).toBeLessThan(120);
	expect(last.y).toBeGreaterThan(450);
	expect(first.x + first.width).toBeLessThanOrEqual(1180);
	expect(first.x).toBeGreaterThan(1180 - 30);

	const red = page.locator('.calmHighlight[data-color="red"]');
	await expect(red).not.toBeInViewport();
	await ticks.nth(1).click();
	await expect(red).toBeInViewport();
	await expect(red).toHaveClass(/is-flash/);
	await expect(bar(page)).toBeHidden();
	await expect(red).not.toHaveClass(/is-flash/, { timeout: 3000 });

	// The ticks follow the article when its height changes.
	await page.evaluate(() => (document.getElementById("spacer").style.height = "300px"));
	await expect.poll(() => ticks.nth(1).evaluate((tick) => tick.getBoundingClientRect().y)).toBeLessThan(last.y - 40);

	await page.locator('.calmHighlight[data-color="green"]').click();
	await page.getByRole("button", { name: "蓝色" }).click();
	await expect(ticks.nth(0)).toHaveAttribute("data-color", "blue");
	await page.getByRole("button", { name: "删除高亮" }).click();
	await expect(ticks).toHaveCount(1);
	await page.locator(".calmHighlight").click();
	await page.getByRole("button", { name: "删除高亮" }).click();
	await expect(map).toBeHidden();
});

test("@webkit shows the full color at once while Raindrop is still saving", async ({ page }) => {
	await page.setViewportSize({ width: 1180, height: 800 });
	let release;
	const held = new Promise((resolve) => (release = resolve));
	await mockRaindrop(page, { hold: (method, path) => (method === "POST" && path === "/raindrop" ? held : null) });
	await openArticle(page);

	await select(page, "first", "enough room");
	await page.getByRole("button", { name: "黄色" }).click();
	const mark = page.locator("#first .calmHighlight");
	await expect(mark).toHaveClass(/is-pending/);
	const paint = () =>
		mark.evaluate(async (element) => {
			await Promise.all(element.getAnimations().map((animation) => animation.finished));
			const style = getComputedStyle(element);
			return [style.backgroundImage, style.backgroundColor, style.textDecorationLine];
		});
	const whileSaving = await paint();

	release();
	await expect(mark).not.toHaveClass(/is-pending/);
	expect(whileSaving).toEqual(await paint());
	expect(whileSaving).toEqual(["none", "rgba(208, 162, 21, 0.26)", "none"]);
});

const notedBookmark = {
	_id: 42,
	link: LINK,
	title: TITLE,
	highlights: [
		{ _id: "s1", text: "gives the words", color: "green", note: "好句" },
		{ _id: "s2", text: "enough room", color: "blue", note: "第二条批注\n<img src=x onerror=alert(1)>" },
		{ _id: "s3", text: "stay with the article", color: "yellow", note: "" },
	],
};
const card = (page) => page.locator(".calmNoteCard");

test("@webkit shows notes in the right margin of a wide window", async ({ page }) => {
	await page.setViewportSize({ width: 1180, height: 800 });
	await mockRaindrop(page, { bookmarks: [notedBookmark] });
	await openArticle(page);
	await page.locator("#calmHighlightLoad").click();

	const notes = page.locator(".calmMarginNote");
	await expect(notes).toHaveCount(2);
	// Measured on the first draw, before anything else redraws the margin.
	const stacked = await notes.evaluateAll((elements) => elements.map((element) => [element.offsetTop, element.offsetHeight]));
	expect(stacked[1][0]).toBeGreaterThanOrEqual(stacked[0][0] + stacked[0][1] + 10);
	await expect(notes.nth(0)).toHaveText("好句");
	await expect(notes.nth(1)).toHaveText("第二条批注\n<img src=x onerror=alert(1)>");
	await expect(page.locator(".calmNoteMargin img")).toHaveCount(0);
	await expect(notes.nth(0)).toHaveAttribute("data-color", "green");
	expect(await page.locator(".calmHighlight[title]").count()).toBe(0);

	const green = page.locator('.calmHighlight[data-color="green"]');
	const markBox = await green.boundingBox();
	const bodyBox = await page.locator("#bodyContainer").boundingBox();
	const first = await notes.nth(0).boundingBox();
	const second = await notes.nth(1).boundingBox();
	expect(Math.abs(first.y - markBox.y)).toBeLessThan(6);
	expect(first.x).toBeGreaterThan(bodyBox.x + bodyBox.width + 20);
	expect(first.x + first.width).toBeLessThan(1180 - 16);
	// Both highlights share a line, so the second note waits below the first.
	expect(second.y).toBeGreaterThanOrEqual(first.y + first.height + 9);

	await notes.nth(0).hover();
	await expect(green).toHaveClass(/is-linked/);
	await green.hover();
	await expect(notes.nth(0)).toHaveClass(/is-linked/);
	await page.waitForTimeout(500);
	await expect(card(page)).toBeHidden();

	await page.mouse.move(5, 5);
	await expect(green).not.toHaveClass(/is-linked/);
	await notes.nth(0).click();
	await expect(bar(page)).toBeVisible();
	await expect(page.locator(".calmHighlightNote textarea")).toBeFocused();
	await expect(page.locator(".calmHighlightNote textarea")).toHaveValue("好句");
	await page.locator(".calmHighlightNote textarea").fill("改过的批注");
	await page.locator(".calmHighlightNote textarea").press("ControlOrMeta+Enter");
	await expect(notes.nth(0)).toHaveText("改过的批注");
});

test("@webkit shows a note card on hover when the window is narrow", async ({ page }) => {
	await page.setViewportSize({ width: 900, height: 800 });
	await mockRaindrop(page, { bookmarks: [notedBookmark] });
	await openArticle(page);
	await page.locator("#calmHighlightLoad").click();
	await expect(page.locator(".calmHighlight")).toHaveCount(3);
	await expect(page.locator(".calmNoteMargin")).toBeHidden();

	await page.locator('.calmHighlight[data-color="yellow"]').hover();
	await page.waitForTimeout(500);
	await expect(card(page)).toBeHidden();

	const green = page.locator('.calmHighlight[data-color="green"]');
	await green.hover();
	await expect(card(page)).toBeVisible();
	await expect(card(page).locator(".calmNoteQuote")).toHaveText("gives the words");
	await expect(card(page).locator(".calmNoteText")).toHaveText("好句");
	const markBox = await green.boundingBox();
	const cardBox = await card(page).boundingBox();
	expect(cardBox.y).toBeGreaterThanOrEqual(markBox.y + markBox.height);

	await page.mouse.move(5, 5);
	await expect(card(page)).toBeHidden();

	await green.hover();
	await expect(card(page)).toBeVisible();
	await card(page).hover();
	await page.waitForTimeout(400);
	await expect(card(page)).toBeVisible();
	await card(page).getByRole("button", { name: "编辑" }).click();
	await expect(card(page)).toBeHidden();
	await expect(bar(page)).toBeVisible();
	await expect(page.locator(".calmHighlightNote textarea")).toHaveValue("好句");
});

test.describe("notes on touch screens", () => {
	test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

	test("@webkit shows a tapped note first, then edits it from the card", async ({ page }) => {
		await mockRaindrop(page, { bookmarks: [notedBookmark] });
		await openArticle(page);
		await page.locator("#calmHighlightLoad").tap();
		await expect(page.locator(".calmHighlight")).toHaveCount(3);
		await expect(page.locator(".calmNoteMargin")).toBeHidden();

		await page.locator('.calmHighlight[data-color="green"]').tap();
		await expect(card(page)).toBeVisible();
		await expect(bar(page)).toBeHidden();
		await expect(card(page).locator(".calmNoteText")).toHaveText("好句");
		const box = await card(page).boundingBox();
		expect(box.x).toBeGreaterThanOrEqual(0);
		expect(box.x + box.width).toBeLessThanOrEqual(390);
		const edit = card(page).getByRole("button", { name: "编辑" });
		expect(Math.round((await edit.boundingBox()).height)).toBeGreaterThanOrEqual(44);
		await edit.tap();
		await expect(card(page)).toBeHidden();
		await expect(bar(page)).toBeVisible();
		await expect(page.locator(".calmHighlightNote textarea")).toHaveValue("好句");

		await page.locator("#first").tap({ position: { x: 4, y: 4 } });
		await expect(bar(page)).toBeHidden();
		await page.locator('.calmHighlight[data-color="yellow"]').tap();
		await expect(bar(page)).toBeVisible();
		await expect(card(page)).toBeHidden();
	});

	test("@webkit edits notes in a cancelable touch sheet, resists scroll jitter, and undoes deletion", async ({ page }) => {
		const store = await mockRaindrop(page, { bookmarks: [notedBookmark] });
		await openArticle(page);
		await page.evaluate(() => document.getElementById("bodyContainer").insertAdjacentHTML("beforeend", '<div style="height: 1600px"></div>'));
		await page.locator("#calmHighlightLoad").tap();

		await page.locator('.calmHighlight[data-color="green"]').tap();
		await expect(card(page)).toBeVisible();
		// Small scroll jitter keeps the note card open; deliberate scroll hides it.
		await page.evaluate(() => window.scrollTo({ top: 10, behavior: "instant" }));
		await page.waitForTimeout(80);
		await expect(card(page)).toBeVisible();
		await page.evaluate(() => window.scrollTo({ top: 80, behavior: "instant" }));
		await expect(card(page)).toBeHidden();

		await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
		await page.locator('.calmHighlight[data-color="green"]').tap();
		await card(page).getByRole("button", { name: "编辑" }).tap();
		await expect(bar(page)).toHaveClass(/is-sheet/);
		await expect(bar(page).locator(".calmHighlightExcerpt")).toHaveText("gives the words");
		await expect(bar(page).locator(".calmHighlightExcerpt")).toHaveAttribute("data-color", "green");
		const cancel = bar(page).getByRole("button", { name: "取消" });
		await expect(cancel).toBeVisible();
		expect(Math.round((await cancel.boundingBox()).height)).toBeGreaterThanOrEqual(44);
		await page.locator(".calmHighlightNote textarea").fill("半截草稿");
		await cancel.tap();
		await expect(bar(page)).toBeHidden();
		expect(saved(store).find((item) => item.text === "gives the words")?.note).toBe("好句");

		// Delete a noted highlight, then undo from the status toast.
		await page.locator('.calmHighlight[data-color="green"]').tap();
		await card(page).getByRole("button", { name: "编辑" }).tap();
		await bar(page).getByRole("button", { name: "删除高亮" }).tap();
		await expect(page.locator('.calmHighlight[data-color="green"]')).toHaveCount(0);
		await expect(page.locator("#calmHighlightStatus")).toHaveText("已删除高亮 · 点此撤销");
		await expect.poll(() => saved(store).length).toBe(2);

		await page.locator("#calmHighlightStatus").tap();
		await expect(page.locator("#calmHighlightStatus")).toHaveText("已恢复高亮。");
		await expect(page.locator('.calmHighlight[data-color="green"]')).toHaveText("gives the words");
		await expect(page.locator('.calmHighlight[data-color="green"]')).toHaveClass(/has-note/);
		await expect.poll(() => saved(store).find((item) => item.text === "gives the words")).toMatchObject({ color: "green", note: "好句" });
	});
});

test.describe("on iPad with Apple Pencil", () => {
	test.use({ hasTouch: true, isMobile: true, viewport: { width: 1024, height: 768 } });

	test("@webkit supports pen hover, interactive highlight map, Scribble focus, and rail chapter pill", async ({ page }) => {
		await mockRaindrop(page, { bookmarks: [notedBookmark] });
		await openArticle(page);
		await page.evaluate(() => {
			const extra = ["Context", "Method", "Evidence", "Tradeoffs", "Practice"]
				.map((title) => `<h2>${title}</h2><p>${"A calm reading surface keeps sections easy to scan. ".repeat(10)}</p>`)
				.join("");
			document.getElementById("bodyContainer").insertAdjacentHTML("beforeend", extra);
			window.dispatchEvent(new Event("resize"));
		});
		await page.locator("#calmHighlightLoad").tap();
		await expect(page.locator(".calmHighlight")).toHaveCount(3);

		// Pen hover on a noted highlight opens the note card.
		await page.locator('.calmHighlight[data-color="green"]').dispatchEvent("pointerover", { pointerType: "pen", bubbles: true });
		await expect(card(page)).toBeVisible();
		await expect(card(page).locator(".calmNoteText")).toHaveText("好句");

		// Clicking Edit with Apple Pencil auto-focuses the textarea for Scribble.
		await card(page).getByRole("button", { name: "编辑" }).dispatchEvent("pointerdown", { pointerType: "pen", bubbles: true });
		await card(page).getByRole("button", { name: "编辑" }).click();
		await expect(page.locator(".calmHighlightNote textarea")).toBeFocused();
		await bar(page).getByRole("button", { name: "取消" }).click();

		// Wide iPad keeps the right-edge highlight map interactive and pen-hoverable.
		const tick = page.locator(".calmHighlightMap .calmHighlightTick").first();
		await expect(tick).toHaveCSS("pointer-events", "auto");
		await tick.dispatchEvent("pointerover", { pointerType: "pen", bubbles: true });
		await expect(card(page)).toBeVisible();
		await expect(card(page).getByRole("button", { name: "编辑" })).toBeHidden();
		await tick.click();
		await expect(card(page)).toBeHidden();

		// Apple Pencil hover over the left section rail shows the floating chapter pill.
		await expect(page.locator(".readerToc")).toBeVisible();
		const targetBtn = page.locator(".readerToc button").nth(2);
		const btnBox = await targetBtn.boundingBox();
		await page.locator(".readerToc").dispatchEvent("pointermove", { pointerType: "pen", clientY: btnBox.y + btnBox.height / 2, bubbles: true });
		const pill = page.locator(".calmTocPill");
		await expect(pill).toBeVisible();
		await expect(pill).toHaveText(await targetBtn.getAttribute("data-label"));
		await page.locator(".readerToc").dispatchEvent("pointerleave", { pointerType: "pen", bubbles: true });
		await expect(pill).toBeHidden();
	});

	test("@webkit keeps AI diagram toolbar compact on phones, adapts to keyboard viewport, and returns from citations", async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.addInitScript(() => {
			window.pele = {
				render() {
					return {
						type: "flowchart",
						svg: '<svg class="pele" viewBox="0 0 300 180"><rect width="300" height="180" fill="var(--pele-surface)"/><g class="pele-node" data-id="n1"><rect x="40" y="20" width="220" height="44" rx="8" fill="var(--pele-surface-alt)" stroke="var(--pele-border)"/><text class="pele-label" x="150" y="46" text-anchor="middle">Quiet Reading</text></g></svg>',
					};
				},
			};
		});
		await mockRaindrop(page, { bookmarks: [notedBookmark] });
		const prompts = [];
		await page.route(CHAT, async (route) => {
			if (route.request().method() === "OPTIONS") {
				await route.fulfill({ status: 204, headers: cors });
				return;
			}
			const body = JSON.parse(route.request().postData());
			const sys = body.messages[0].content;
			prompts.push(sys);
			const content = sys.includes("NotebookLM-style")
				? "- 原文强调留白能建立阅读节奏 [P1]。"
				: [
						"```mermaid",
						"flowchart TD",
						'  A["Quiet Reading"] --> B["Raindrop"]',
						"```",
						"<thesis>留白建立阅读节奏 [P1]。</thesis>",
						"<extend>",
						"- 延伸：对比纸质书页边留白",
						"</extend>",
					].join("\n");
			await route.fulfill({
				status: 200,
				headers: { ...cors, "Content-Type": "application/json" },
				body: JSON.stringify({ choices: [{ message: { content } }] }),
			});
		});

		await openArticle(page);
		await page.locator("#calmHighlightLoad").tap();
		await expect(page.locator(".calmHighlight")).toHaveCount(3);
		await page.locator("#calmHighlightList").tap();
		await page.locator(".calmHighlightsSheet").getByRole("button", { name: "AI 知识图解" }).tap();

		const modal = page.locator(".calmDiagramModal");
		await expect(modal).toBeVisible();
		await expect(modal.locator(".calmDiagramCanvas svg .pele-node")).toBeVisible();
		expect(prompts[0]).toContain("narrow phone screen");

		// Controls stay on one compact strip (~38px); workspace stacks cleanly vertically on phones.
		const { controlsBox, visualBox, asideBox, workspaceBox, citeBox } = await modal.evaluate((el) => ({
			controlsBox: el.querySelector(".calmDiagramControls").getBoundingClientRect().toJSON(),
			visualBox: el.querySelector(".calmDiagramVisual").getBoundingClientRect().toJSON(),
			asideBox: el.querySelector(".calmDiagramAside").getBoundingClientRect().toJSON(),
			workspaceBox: el.querySelector(".calmDiagramWorkspace").getBoundingClientRect().toJSON(),
			citeBox: el.querySelector(".calmCite").getBoundingClientRect().toJSON(),
		}));
		expect(controlsBox.height).toBeLessThan(56);
		expect(asideBox.y).toBeGreaterThanOrEqual(visualBox.y + visualBox.height - 2);
		expect(workspaceBox.height).toBeGreaterThan(420);
		expect(citeBox.height).toBeGreaterThanOrEqual(22);

		// Tapping a node opens a deep-dive card; tapping [1] jumps to the paragraph and shows a one-tap return toast.
		await modal.locator(".calmDiagramCanvas svg .pele-node").first().tap();
		await expect(modal.locator(".calmThreadItem")).toHaveCount(1);

		await modal.locator('.calmInsightThesis .calmCite[data-cite="1"]').tap();
		await expect(modal).toBeHidden();
		await expect(page.locator("#first")).toHaveClass(/calmCiteTarget/);
		await expect(page.locator("#calmHighlightStatus")).toHaveText("已定位到第 1 段 · 点此回到图解");

		// Tapping the bottom toast reopens the diagram with the deep-dive thread intact.
		await page.locator("#calmHighlightStatus").tap();
		await expect(modal).toBeVisible();
		await expect(modal.locator(".calmThreadItem")).toHaveCount(1);
	});
});

test("@webkit opens highlights overview sheet, exports Markdown, and supports desktop shortcuts", async ({ page }) => {
	await page.setViewportSize({ width: 1180, height: 800 });
	await page.addInitScript(() => {
		window.__copied = [];
		Object.defineProperty(navigator, "clipboard", {
			configurable: true,
			value: { writeText: (text) => (window.__copied.push(text), Promise.resolve()) },
		});
	});
	const store = await mockRaindrop(page, { bookmarks: [notedBookmark] });
	await openArticle(page);
	await expect(page.locator("#calmHighlightList")).toBeHidden();

	// Shift+H loads saved highlights and surfaces the highlight count badge.
	await page.keyboard.press("Shift+H");
	await expect(page.locator(".calmHighlight")).toHaveCount(3);
	await expect(page.locator("#calmHighlightList")).toBeVisible();
	await expect(page.locator("#calmHighlightCount")).toHaveText("3");

	// Quiet end-of-article entry appears once highlights exist.
	const endNotes = page.locator(".calmEndNotes");
	await expect(endNotes).toBeVisible();
	await expect(endNotes.locator(".calmEndNotesCount")).toHaveText("本文 3 条高亮");

	// Shift+E opens the non-modal right-side highlights drawer on desktop and copies clean Markdown.
	await page.keyboard.press("Shift+E");
	const sheet = page.locator(".calmHighlightsSheet");
	await expect(sheet).toBeVisible();
	await expect(page.locator(".calmHighlightsBackdrop")).toBeHidden();
	await expect(sheet.locator(".calmHighlightsTitle")).toHaveText("高亮与批注（3）");
	await expect(sheet.locator(".calmSheetItem")).toHaveCount(3);
	await sheet.getByRole("button", { name: "复制 Markdown" }).click();
	const md = await page.evaluate(() => window.__copied.at(-1));
	expect(md).toContain(`# ${TITLE}\n${LINK}`);
	expect(md).toContain("> gives the words\n\n好句");
	expect(md).toContain("> stay with the article");
	await expect(page.locator("#calmHighlightStatus")).toHaveText("已复制 3 条高亮（Markdown）。");

	// Clicking a highlight quote jumps & flashes without closing the desktop drawer.
	const firstCard = sheet.locator(".calmSheetItem").first();
	await firstCard.locator(".calmSheetQuoteBtn").click();
	await expect(sheet).toBeVisible();
	await expect(firstCard).toHaveClass(/is-active/);

	// Inline recolor, inline note editing, and inline delete + undo right inside the drawer.
	await firstCard.locator('.calmSheetSwatch[data-color="blue"]').click();
	await expect(firstCard).toHaveAttribute("data-color", "blue");
	await expect(page.locator('#first .calmHighlight[data-color="blue"]', { hasText: "gives the words" })).toHaveCount(1);

	await firstCard.locator(".calmSheetNoteTrigger").click();
	await firstCard.locator(".calmSheetNoteInput").fill("抽屉内精修批注");
	await firstCard.locator(".calmSheetNoteSave").click();
	await expect(firstCard.locator(".calmSheetNoteTrigger")).toHaveText("抽屉内精修批注");
	await expect.poll(() => saved(store).find((item) => item.text === "gives the words")?.note).toBe("抽屉内精修批注");

	await sheet.locator(".calmSheetItem").nth(1).locator(".calmSheetDelete").click();
	await expect(sheet.locator(".calmSheetItem")).toHaveCount(2);
	await expect(page.locator("#calmHighlightStatus")).toHaveText("已删除高亮 · 点此撤销");
	await page.locator("#calmHighlightStatus").click();
	await expect(sheet.locator(".calmSheetItem")).toHaveCount(3);

	// Escape closes the desktop drawer cleanly.
	await page.keyboard.press("Escape");
	await expect(sheet).toBeHidden();

	// Clicking the end-of-article entry reopens the drawer; narrow view closes on jump.
	await endNotes.locator(".calmEndNotesOpen").click();
	await expect(sheet).toBeVisible();
	await page.setViewportSize({ width: 390, height: 844 });
	await sheet.locator(".calmSheetQuoteBtn").first().click();
	await expect(sheet).toBeHidden();
	await page.setViewportSize({ width: 1180, height: 800 });

	// Number shortcuts 1-4 highlight selected text, N opens note, Backspace deletes.
	await select(page, "chinese", "中文高亮");
	await expect(bar(page)).toBeVisible();
	await page.keyboard.press("2");
	await expect(page.locator('#chinese .calmHighlight[data-color="green"]')).toHaveText("中文高亮");
	await expect(page.locator("#calmHighlightCount")).toHaveText("4");

	await page.keyboard.press("n");
	await expect(page.locator(".calmHighlightNote textarea")).toBeFocused();
	await page.keyboard.press("Escape");
	await page.keyboard.press("Backspace");
	await expect(page.locator("#chinese .calmHighlight")).toHaveCount(0);
	await expect(page.locator("#calmHighlightCount")).toHaveText("3");
	await expect(page.locator("#calmHighlightStatus")).toHaveText("已删除高亮 · 点此撤销");
	await expect.poll(() => saved(store).length).toBe(3);
});

test("@webkit generates an AI Pele knowledge diagram, supports node deep-dive, citations, sparks, inquiry, and lightbox", async ({ page }) => {
	await page.setViewportSize({ width: 1180, height: 800 });
	await page.addInitScript(() => {
		window.__copied = [];
		Object.defineProperty(navigator, "clipboard", {
			configurable: true,
			value: { writeText: (text) => (window.__copied.push(text), Promise.resolve()) },
		});
		window.pele = {
			render(source) {
				if (source.includes("BROKEN")) {
					const err = new Error("Syntax error on line 2");
					err.snippet = "  BROKEN:bad";
					throw err;
				}
				const isFlow = /^\s*flowchart/i.test(source);
				return {
					type: isFlow ? "flowchart" : "mindmap",
					svg: `<svg class="pele" viewBox="0 0 360 160"><rect width="360" height="160" fill="var(--pele-surface)"/><g class="pele-node" data-id="n1"><rect x="16" y="24" width="150" height="44" rx="8" fill="var(--pele-surface-alt)" stroke="var(--pele-border)"/><text class="pele-label" x="91" y="50" text-anchor="middle">Quiet Reading</text></g><g class="pele-node" data-id="n2"><rect x="196" y="24" width="144" height="44" rx="8" fill="var(--pele-surface-alt)" stroke="var(--pele-border)"/><text class="pele-label" x="268" y="50" text-anchor="middle">${isFlow ? "FLOW" : "MINDMAP"}</text></g></svg>`,
				};
			},
		};
	});
	await mockRaindrop(page, { bookmarks: [notedBookmark] });
	let llmCalls = 0;
	const seenRequests = [];
	await page.route(CHAT, async (route) => {
		if (route.request().method() === "OPTIONS") {
			await route.fulfill({ status: 204, headers: cors });
			return;
		}
		llmCalls++;
		const body = JSON.parse(route.request().postData());
		const sys = body.messages[0].content;
		const user = body.messages[1].content;
		seenRequests.push({ sys, user });
		if (sys.includes("NotebookLM-style")) {
			const currentInquiry = user.split("Reader's current inquiry:")[1] || "";
			const answer = currentInquiry.includes("Quiet Reading")
				? "核心机制：留白为阅读建立节奏 [P1]。\n- 与 Raindrop 高亮形成沉淀闭环 [P2]"
				: currentInquiry.includes("如何验证这套流程")
					? "- 先在长文中核对原始段落依据 [P1]，再检验跨语境高亮表现 [P3]。"
					: "- 原文强调中文段落也能独立定位 [P3]，可迁移到卡片盒原子笔记体系。";
			const sse = [
				`data: ${JSON.stringify({ choices: [{ delta: { content: answer } }] })}`,
				"data: [DONE]",
				"",
			].join("\n\n");
			await route.fulfill({
				status: 200,
				headers: { ...cors, "Content-Type": "text/event-stream" },
				body: sse,
			});
			return;
		}
		let content;
		if (llmCalls === 1) {
			content = [
				"```mermaid",
				"mindmap",
				"  BROKEN:bad",
				"```",
				"<thesis>留白让文字建立自己的阅读节奏 [P1]，高亮把个人思考留在原地 [P2]。</thesis>",
				"<blindspot>原文还强调中文段落也需要独立定位支持 [P3]，未高亮部分包含多语境边界。</blindspot>",
				"<extend>",
				"- 可类比建筑空间设计：留白决定动线与专注度",
				"- 追问：当文章超过 20 条高亮时，结构压缩会损失哪些细节？",
				"</extend>",
			].join("\n");
		} else if (sys.includes("Fix the Mermaid diagram syntax error")) {
			content = "```mermaid\nmindmap\n  root((Quiet Reading))\n    Rhythm\n    Raindrop\n```";
		} else {
			content = [
				"```mermaid",
				"flowchart TD",
				'  A["Quiet Reading"] --> B["Raindrop Highlights"]',
				"```",
				"<thesis>克制界面降低认知负荷 [P1]，再通过高亮外化知识结构 [P2]。</thesis>",
				"<extend>",
				"- 可类比卡片盒笔记：节点独立且可回溯出处",
				"</extend>",
			].join("\n");
		}
		await route.fulfill({
			status: 200,
			headers: { ...cors, "Content-Type": "application/json" },
			body: JSON.stringify({ choices: [{ message: { content } }] }),
		});
	});

	await openArticle(page);
	await page.keyboard.press("Shift+H");
	await expect(page.locator(".calmHighlight")).toHaveCount(3);

	// Open highlights sheet and launch AI diagram; numbered full article context is sent alongside highlights,
	// PeleError triggers one silent self-repair pass while preserving cited thesis/blindspot/extend insights.
	await page.keyboard.press("Shift+E");
	await page.locator(".calmHighlightsSheet").getByRole("button", { name: "AI 知识图解" }).click();
	const modal = page.locator(".calmDiagramModal");
	await expect(modal).toBeVisible();
	await expect(modal.locator(".calmDiagramCanvas svg")).toBeVisible();
	await expect(modal.locator(".calmDiagramBadge")).toHaveText("思维导图");
	await expect(modal.locator(".calmInsightThesis")).toContainText("留白让文字建立自己的阅读节奏");
	await expect(modal.locator(".calmInsightThesis .calmCite")).toHaveCount(2);
	await expect(modal.locator(".calmInsightBlindspot")).toContainText("中文段落");
	await expect(modal.locator(".calmInsightBlindspot .calmCite")).toHaveText(["3"]);
	await expect(modal.locator(".calmExtendBtn")).toHaveCount(2);
	expect(llmCalls).toBe(2);
	expect(seenRequests[0].sys).toContain("concise conceptual distillation");
	expect(seenRequests[0].user).toContain("Full article context");
	expect(seenRequests[0].user).toContain("[P1]");
	expect(seenRequests[0].user).toContain(`[P3] ${chinese}`);

	// On wide Mac layouts, diagram canvas sits left and notes/inquiry sit side-by-side on the right.
	const visualBox = await modal.locator(".calmDiagramVisual").boundingBox();
	const asideBox = await modal.locator(".calmDiagramAside").boundingBox();
	expect(asideBox.x).toBeGreaterThanOrEqual(visualBox.x + visualBox.width - 2);
	expect(Math.abs(asideBox.y - visualBox.y)).toBeLessThan(4);

	// Click a node on the initial 结构 tab so we can verify per-tab retention when switching away and back.
	await modal.locator(".calmDiagramCanvas svg .pele-node").first().click();
	await expect(modal.locator(".calmDiagramCanvas svg .pele-node").first()).toHaveClass(/is-active/);
	await expect(modal.locator(".calmThreadItem")).toHaveCount(1);
	expect(llmCalls).toBe(3);

	// Switch angle to 因果 and scope to 全文; old 结构 tab stays cached with data-state="ready".
	await modal.getByRole("radio", { name: "因果" }).click();
	await expect.poll(() => llmCalls).toBe(4);
	expect(seenRequests[3].sys).toContain("first-principles & causal breakdown");
	await expect(modal.locator(".calmDiagramBadge")).toHaveText("流程图");
	await expect(modal.locator(".calmDiagramCanvas svg")).toContainText("FLOW");
	await expect(modal.locator(".calmThreadItem")).toHaveCount(0);
	await expect(modal.getByRole("radio", { name: "结构" })).toHaveAttribute("data-state", "ready");

	await modal.getByRole("radio", { name: "全文" }).click();
	await expect.poll(() => llmCalls).toBe(5);
	expect(seenRequests[4].user).toContain("Article text");

	// Clicking a Pele SVG node highlights it and streams a source-grounded deep-dive with clickable citations.
	const firstNode = modal.locator(".calmDiagramCanvas svg .pele-node").first();
	await firstNode.click();
	await expect(firstNode).toHaveClass(/is-active/);
	await expect(modal.locator(".calmThreadItem")).toHaveCount(1);
	await expect(modal.locator(".calmThreadItem").first().locator(".calmThreadKind")).toHaveText("节点深挖");
	await expect(modal.locator(".calmThreadItem").first().locator(".calmThreadTitle")).toHaveText("Quiet Reading");
	await expect(modal.locator(".calmThreadItem").first().locator(".calmCite")).toHaveText(["1", "2"]);
	expect(llmCalls).toBe(6);

	// Clicking a thinking-extension spark streams a grounded follow-up card.
	await modal.locator(".calmExtendBtn").first().click();
	await expect(modal.locator(".calmThreadItem")).toHaveCount(2);
	await expect(modal.locator(".calmThreadItem").nth(1).locator(".calmThreadKind")).toHaveText("思维拓展");
	expect(llmCalls).toBe(7);

	// Submitting a custom question streams a follow-up card and gets exported in 复制笔记.
	await modal.locator(".calmDiagramAskInput").fill("如何验证这套流程？");
	await modal.locator(".calmDiagramAskSubmit").click();
	await expect(modal.locator(".calmThreadItem")).toHaveCount(3);
	await expect(modal.locator(".calmThreadItem").nth(2).locator(".calmThreadKind")).toHaveText("追问");
	await expect(modal.locator(".calmThreadItem").nth(2).locator(".calmThreadTitle")).toHaveText("如何验证这套流程？");
	await expect(modal.locator(".calmThreadItem").nth(2).locator(".calmCite")).toHaveText(["1", "3"]);
	expect(llmCalls).toBe(8);

	// Switching back to 我的高亮 -> 结构 restores its cached mindmap, active node, and 1 deep-dive with ZERO extra LLM calls.
	await modal.getByRole("radio", { name: "我的高亮" }).click();
	await expect(modal.locator(".calmDiagramBadge")).toHaveText("流程图");
	await expect(modal.locator(".calmThreadItem")).toHaveCount(0);
	await modal.getByRole("radio", { name: "结构" }).click();
	await expect(modal.locator(".calmDiagramBadge")).toHaveText("思维导图");
	await expect(modal.locator(".calmDiagramCanvas svg .pele-node").first()).toHaveClass(/is-active/);
	await expect(modal.locator(".calmThreadItem")).toHaveCount(1);
	expect(llmCalls).toBe(8);

	// Switching back to 因果 -> 全文 restores its cached flowchart and all 3 deep-dive items with ZERO regeneration.
	await modal.getByRole("radio", { name: "因果" }).click();
	await modal.getByRole("radio", { name: "全文" }).click();
	await expect(modal.locator(".calmDiagramBadge")).toHaveText("流程图");
	await expect(modal.locator(".calmThreadItem")).toHaveCount(3);
	expect(llmCalls).toBe(8);

	// Mac keyboard shortcuts 1-4 switch diagram angles (ignored while typing inside the Ask input).
	await modal.locator(".calmDiagramAskInput").focus();
	await page.keyboard.type("1");
	await expect(modal.getByRole("radio", { name: "因果" })).toHaveAttribute("aria-checked", "true");
	await modal.locator(".calmDiagramAskInput").fill("");
	await modal.focus();
	await page.keyboard.press("1");
	await expect(modal.getByRole("radio", { name: "结构" })).toHaveAttribute("aria-checked", "true");
	await expect.poll(() => llmCalls).toBe(9);
	await page.keyboard.press("2");
	await expect(modal.getByRole("radio", { name: "因果" })).toHaveAttribute("aria-checked", "true");
	await expect(modal.locator(".calmThreadItem")).toHaveCount(3);
	expect(llmCalls).toBe(9);

	await modal.getByRole("button", { name: "复制 Mermaid 源码" }).click();
	expect(await page.evaluate(() => window.__copied.at(-1))).toContain("flowchart TD");
	await expect(modal.getByRole("button", { name: "复制 Mermaid 源码" })).toHaveClass(/is-copied/);

	await modal.getByRole("button", { name: "复制笔记" }).click();
	const note = await page.evaluate(() => window.__copied.at(-1));
	expect(note).toContain("```mermaid\nflowchart TD");
	expect(note).toContain("核心主线");
	expect(note).toContain("## 深挖与追问");
	expect(note).toContain("### [节点深挖] Quiet Reading");
	expect(note).toContain("### [追问] 如何验证这套流程？");
	await expect(modal.locator(".calmDiagramSave")).toHaveText("已复制");

	// Zoom diagram into full-screen lightbox; Escape closes lightbox while keeping modal open.
	await modal.getByRole("button", { name: "放大查看" }).click();
	const lightbox = page.locator(".calmLightbox");
	await expect(lightbox).toBeVisible();
	await expect(lightbox.locator(".calmLightboxImg")).toHaveAttribute("src", /^data:image\/svg\+xml/);
	await page.keyboard.press("Escape");
	await expect(lightbox).toBeHidden();
	await expect(modal).toBeVisible();

	// Clicking a [1] citation closes the diagram modal and flashes the exact source paragraph.
	await modal.locator('.calmInsightThesis .calmCite[data-cite="1"]').click();
	await expect(modal).toBeHidden();
	await expect(page.locator("#first")).toHaveClass(/calmCiteTarget/);

	// Reopening the same diagram via Shift+M uses cache and preserves the deep-dive thread.
	await page.keyboard.press("Shift+M");
	await expect(modal).toBeVisible();
	await expect(modal.locator(".calmThreadItem")).toHaveCount(3);
	expect(llmCalls).toBe(9);

	// Only clicking explicit 重新生成 triggers a fresh generation for the active tab.
	await modal.getByRole("button", { name: "重新生成" }).click();
	await expect.poll(() => llmCalls).toBe(10);
	await expect(modal.locator(".calmThreadItem")).toHaveCount(0);

	await page.keyboard.press("Escape");
	await expect(modal).toBeHidden();
});
