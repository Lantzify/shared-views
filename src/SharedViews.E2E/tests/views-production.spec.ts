import { expect, test, type Page } from '@playwright/test';
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import {
	API,
	SHARED,
	admin,
	apiDelete,
	apiDeleteFolder,
	apiGet,
	apiPost,
	apiPostFolder,
	apiPut,
	apiRename,
	expand,
	expectEditorToContain,
	login,
	openSettings,
	restoreViews,
	snapshotViews,
	treeItem,
	viewsFolders,
} from './helpers';

// Runs only under playwright.production.config.ts, against a demo site in Production mode.
const EMPTY_FOLDER = join(SHARED, 'ProductionEmpty');
let snapshot: ReturnType<typeof snapshotViews>;
let folders: string[];

// A folder a stopped run left behind is cleared before the snapshot. A write the site fails to refuse would change Views, so each test puts it back as it was.
test.beforeEach(() => {
	rmSync(EMPTY_FOLDER, { recursive: true, force: true });
	snapshot = snapshotViews();
	folders = viewsFolders();
});
test.afterEach(() => {
	viewsFolders()
		.filter((f) => !folders.includes(f))
		.forEach((f) => rmSync(f, { recursive: true, force: true }));
	snapshotViews().forEach((_, file) => !snapshot.has(file) && rmSync(file));
	folders.filter((f) => !existsSync(f)).forEach((f) => mkdirSync(f, { recursive: true }));
	restoreViews(snapshot);
});

async function openLayout(page: Page) {
	await openSettings(page);
	await expand(treeItem(page, 'Views'));
	await expand(treeItem(page, 'Shared'));
	await treeItem(page, '_Layout.cshtml').click();
	await expectEditorToContain(page, 'Shared Views demo');
}

test('S5 AC1: the actions on Views, Shared and _Layout.cshtml offer no Create, Rename or Delete', async ({ page }) => {
	await login(page, admin);
	await openSettings(page);
	await expand(treeItem(page, 'Views'));
	await expand(treeItem(page, 'Shared'));

	for (const label of ['Views', 'Shared', '_Layout.cshtml']) {
		const item = treeItem(page, label).first();
		await item.locator('#menu-item').first().hover({ force: true });
		const bundle = item.locator('umb-entity-actions-bundle').first();
		await expect(bundle, label).toBeAttached();
		await expect(bundle.locator('uui-button[label], #action-modal'), label).toHaveCount(0);
	}
});

test('S5 AC2: the code editor of Shared/_Layout.cshtml is read-only and has no Save button', async ({ page }) => {
	await login(page, admin);
	await openLayout(page);
	await expect(page.locator('umb-code-editor')).toHaveAttribute('readonly', '');
	await page.locator('umb-code-editor .view-lines').click();
	await page.keyboard.type('typed');
	await expect(page.locator('umb-code-editor .view-lines')).not.toContainText('typed');
	await expect(page.locator('umb-workspace-footer uui-tag')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Save', exact: true })).toHaveCount(0);
});

test('S5 AC2: the Query builder button of Shared/_Layout.cshtml is disabled', async ({ page }) => {
	await login(page, admin);
	await openLayout(page);
	await expect(page.locator('#query-builder-button')).toHaveAttribute('disabled', '');
});

test('S5 AC3: clicking the "Production mode" tag opens the CMS explanation', async ({ page }) => {
	await login(page, admin);
	await openLayout(page);
	// The CMS's tag is a button with no accessible name, so it is found as the footer's tag.
	await page.locator('umb-workspace-footer uui-tag').click();
	await expect(page.locator('umb-info-modal').getByText('Content is not editable when using runtime mode')).toBeVisible();
});

test('S5 AC4: GET Shared/_Layout.cshtml answers 200 with the content', async ({ page }) => {
	await login(page, admin);
	const response = await apiGet(page, `${API}/${encodeURIComponent('Shared/_Layout.cshtml')}`);
	expect(response.status()).toBe(200);
	expect(await response.json()).toMatchObject({ path: '/Shared/_Layout.cshtml', content: expect.stringContaining('Shared Views demo') });
});

test('S5 AC5: file update, create, rename and delete, and folder create and delete each answer 400 NotAllowedInProductionMode and change nothing', async ({ page }) => {
	// The folder to delete is empty, so only the Production check stands between the call and its removal.
	mkdirSync(EMPTY_FOLDER);
	const expectedFolders = viewsFolders();
	await login(page, admin);

	const calls = {
		update: () => apiPut(page, `${API}/${encodeURIComponent('Shared/_Layout.cshtml')}`, 'changed'),
		create: () => apiPost(page, 'ProductionNew', 'Shared'),
		rename: () => apiRename(page, 'Shared/Error.cshtml', 'ProductionRenamed'),
		delete: () => apiDelete(page, 'Shared/Error.cshtml'),
		folderCreate: () => apiPostFolder(page, 'ProductionFolder', 'Shared'),
		folderDelete: () => apiDeleteFolder(page, 'Shared/ProductionEmpty'),
	};
	for (const [name, call] of Object.entries(calls)) {
		const response = await call();
		expect(response.status(), name).toBe(400);
		expect(await response.json(), name).toMatchObject({ operationStatus: 'NotAllowedInProductionMode' });
	}

	expect(snapshotViews()).toEqual(snapshot);
	expect(viewsFolders()).toEqual(expectedFolders);
});
