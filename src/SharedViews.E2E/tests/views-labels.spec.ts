import { expect, test, type Page } from '@playwright/test';
import { expand, login, settingsUser, templatingMenu, treeItem } from './helpers';

const headers = { Authorization: 'Bearer [redacted]' };
const USER_API = '/umbraco/management/api/v1/user';

// The backoffice language is the user's own setting, so the test sets it through the Management API and puts it back after.
async function setLanguage(page: Page, languageIsoCode: string) {
	const { id } = await (await page.request.get(`${USER_API}/current`, { headers })).json();
	const user = await (await page.request.get(`${USER_API}/${id}`, { headers })).json();
	const response = await page.request.put(`${USER_API}/${id}`, { headers, data: { ...user, languageIsoCode } });
	expect(response.status()).toBe(200);
}

// The labels of an item's actions: the buttons next to it, then the entries of its "..." menu when it has one.
async function actionLabels(page: Page, label: string) {
	const item = treeItem(page, label).first();
	await item.locator('#menu-item').first().hover({ force: true });
	const labels = await item.locator('umb-entity-actions-bundle').first().locator('uui-button[label]').evaluateAll((els) => els.map((e) => e.getAttribute('label')));
	if (await item.locator('#action-modal').count()) {
		await item.locator('#action-modal').first().click({ force: true });
		labels.push(...(await page.locator('umb-entity-action-list uui-menu-item').evaluateAll((els) => els.map((e) => e.getAttribute('label')))));
		await page.keyboard.press('Escape');
	}
	return labels;
}

// Puts the language back whatever the test does. A request from the test's own page can hang while the backoffice is open on it, so this logs in on a page of its own.
test.afterEach(async ({ browser }) => {
	const page = await (await browser.newContext({ baseURL: process.env.URL, ignoreHTTPSErrors: true })).newPage();
	await login(page, settingsUser);
	await setLanguage(page, 'en-US');
	await page.context().close();
});

test('S1 AC6: a Japanese user sees translated labels, not raw keys, in the Views tree and its "..." menus', async ({ page }) => {
	await login(page, settingsUser);
	await setLanguage(page, 'ja');
	await page.goto('/umbraco/section/settings');
	await expect(templatingMenu(page).locator('uui-menu-item[label="ビュー"]')).toBeVisible();
	await expand(treeItem(page, 'ビュー'));
	await expand(treeItem(page, 'Shared'));

	for (const label of ['Shared', '_Layout.cshtml']) {
		const labels = await actionLabels(page, label);
		expect(labels.length, label).toBeGreaterThan(0);
		// A raw key reads like sectionName_keyName.
		for (const text of labels) expect(text, `${label}: ${text}`).not.toMatch(/^#?[a-zA-Z]+_[a-zA-Z]+/);
		await page.keyboard.press('Escape');
	}
});
