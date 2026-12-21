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

// The labels of an item's actions: the buttons next to it, then the entries of its "..." menu, which has menuEntries of them (none when the item has no menu).
// The menu's list is made when the dropdown opens and fills one entry at a time, and a closed one stays in the DOM, so the read is scoped to this item's own actions and waits for every entry.
async function actionLabels(page: Page, label: string, menuEntries: number) {
	const item = treeItem(page, label).first();
	await item.locator('#menu-item').first().hover({ force: true });
	const bundle = item.locator('umb-entity-actions-bundle').first();
	await expect(bundle.locator('uui-button[label]').first()).toBeVisible();
	const labels = await bundle.locator('uui-button[label]').evaluateAll((els) => els.map((e) => e.getAttribute('label')));
	await expect(bundle.locator('#action-modal')).toHaveCount(menuEntries ? 1 : 0);
	if (menuEntries) {
		await bundle.locator('#action-modal').click({ force: true });
		const entries = bundle.locator('umb-entity-action-list uui-menu-item');
		await expect(entries).toHaveCount(menuEntries);
		labels.push(...(await entries.evaluateAll((els) => els.map((e) => e.getAttribute('label')))));
		await page.keyboard.press('Escape');
	}
	return labels;
}

// A raw key reads like sectionName_keyName.
const expectTranslated = (where: string, labels: (string | null)[]) => {
	expect(labels.length, where).toBeGreaterThan(0);
	for (const text of labels) expect(text, `${where}: ${text}`).not.toMatch(/^#?[a-zA-Z]+_[a-zA-Z]+/);
};

test.afterEach(async ({ page }) => {
	await setLanguage(page, 'en-US');
});

test('S1 AC6: a Japanese user sees translated labels, not raw keys, in the Views tree and its "..." menus', async ({ page }) => {
	await login(page, settingsUser);
	await setLanguage(page, 'ja');
	await page.goto('/umbraco/section/settings');
	await expect(templatingMenu(page).locator('uui-menu-item[label="ビュー"]')).toBeVisible();
	await expand(treeItem(page, 'ビュー'));
	await expand(treeItem(page, 'Shared'));

	// The Views root has only its Create button, a folder has Create next to its "..." menu of two, a file a Delete button and a menu of two.
	for (const [label, menuEntries] of [['ビュー', 0], ['Shared', 2], ['_Layout.cshtml', 2]] as const) {
		expectTranslated(label, await actionLabels(page, label, menuEntries));
		await page.keyboard.press('Escape');
	}

	// Shared's Create chooser offers New file and Folder.
	const shared = treeItem(page, 'Shared').first();
	await shared.locator('#menu-item').first().hover({ force: true });
	await shared.locator('umb-entity-actions-bundle').first().locator('uui-button[label]').first().click();
	const options = page.locator('umb-entity-create-option-action-list-modal umb-ref-item');
	await expect(options).toHaveCount(2);
	const names = await options.evaluateAll((els) => els.map((e) => e.getAttribute('name')));
	expect(names).toContain('新しいファイル');
	expectTranslated('Create chooser', names);
});
