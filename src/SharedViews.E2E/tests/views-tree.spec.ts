import { expect, test } from '@playwright/test';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
	API,
	VIEWS_DIR,
	admin,
	apiGet,
	childLabels,
	expand,
	login,
	menuLabels,
	openSettings,
	treeItem,
	withoutFolders,
} from './helpers';

test.beforeEach(async ({ page }) => {
	await login(page, admin);
	await openSettings(page);
});

test('S1 AC1: Views sits right after Partial Views under Templating', async ({ page }) => {
	const labels = await menuLabels(page);
	expect(labels).toContain('Views');
	expect(labels.indexOf('Views')).toBe(labels.indexOf('Partial Views') + 1);
});

test('S1 AC2: Views lists Components and Shared, not Partials', async ({ page }) => {
	const views = treeItem(page, 'Views');
	await expand(views);
	await expect.poll(() => childLabels(views)).toEqual(['Components', 'Shared']);
});

test('S1 AC3: Views lists no files from its root', async ({ page }) => {
	const views = treeItem(page, 'Views');
	await expand(views);
	await expect.poll(() => childLabels(views)).toHaveLength(2);
	expect(await childLabels(views)).not.toContain('_ViewImports.cshtml');
	expect(await childLabels(views)).not.toContain('Home.cshtml');
});

test('S1 AC4: Shared lists DisplayTemplates, _Layout.cshtml and Error.cshtml, not notes.txt', async ({ page }) => {
	await expand(treeItem(page, 'Views'));
	const shared = treeItem(page, 'Shared');
	await expand(shared);
	await expect.poll(() => childLabels(shared)).toEqual(['DisplayTemplates', '_Layout.cshtml', 'Error.cshtml']);
});

test('S1 AC5: Views has no expand arrow when it holds only Partials and root files', async ({ page }) => {
	await withoutFolders(['Components', 'Shared'], async () => {
		await openSettings(page);
		await expect(treeItem(page, 'Views')).toBeVisible();
		await expect(treeItem(page, 'Views').locator('#caret-button')).toHaveCount(0);
	});
});

test('S1 AC7: the API answers for a folder of 500 files in under 200 ms', async ({ page }) => {
	const folder = join(VIEWS_DIR, 'Perf500');
	mkdirSync(folder, { recursive: true });
	try {
		for (let i = 0; i < 500; i++) writeFileSync(join(folder, `View${i}.cshtml`), `<p>${i}</p>`);
		const url = `${API}/tree/children?parentPath=Perf500&skip=0&take=500`;
		const warmUp = await apiGet(page, url);
		expect(warmUp.status()).toBe(200);

		const started = performance.now();
		const response = await apiGet(page, url);
		const elapsed = performance.now() - started;

		expect(response.status()).toBe(200);
		expect((await response.json()).total).toBe(500);
		expect(elapsed).toBeLessThan(200);
	} finally {
		rmSync(folder, { recursive: true, force: true });
	}
});

test('S1 AC4: a folder with only non-cshtml files has no expand arrow', async ({ page }) => {
	const folder = join(VIEWS_DIR, 'OnlyNotes');
	mkdirSync(folder, { recursive: true });
	try {
		writeFileSync(join(folder, 'notes.txt'), 'not a view');
		await openSettings(page);
		await expand(treeItem(page, 'Views'));
		await expect(treeItem(page, 'OnlyNotes')).toBeVisible();
		await expect(treeItem(page, 'OnlyNotes').locator('#caret-button')).toHaveCount(0);
	} finally {
		rmSync(folder, { recursive: true, force: true });
	}
});

