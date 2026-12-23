import { expect, test, type Page } from '@playwright/test';
import { existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import {
	SHARED,
	VIEWS_DIR,
	admin,
	apiDeleteFolder,
	apiPostFolder,
	clickTreeAction,
	expand,
	login,
	openSettings,
	snapshotViews,
	treeItem,
	viewsFolders,
	withoutFolders,
} from './helpers';

const COMPONENTS = join(VIEWS_DIR, 'Components');
const EDITOR_TEMPLATES = join(SHARED, 'EditorTemplates');
let snapshot: ReturnType<typeof snapshotViews>;
let folders: string[];

// A test that creates or deletes folders leaves the demo site as it found it, whatever it does.
test.beforeEach(() => {
	snapshot = snapshotViews();
	folders = viewsFolders();
});
test.afterEach(() => {
	viewsFolders()
		.filter((f) => !folders.includes(f))
		.forEach((f) => rmSync(f, { recursive: true, force: true }));
	folders.filter((f) => !existsSync(f)).forEach((f) => mkdirSync(f, { recursive: true }));
});

// The Views root has one create option, so Create opens the folder dialog at once. A folder has two, so its Create asks which first.
const createFolder = async (page: Page, name: string) => {
	await page.getByRole('textbox', { name: 'Enter a folder name' }).fill(name);
	await page.getByRole('button', { name: 'Create folder', exact: true }).click();
};
const chooseFolder = (page: Page) => page.getByRole('button', { name: /^Folder/ }).click();

test('S4 AC1: Create › Folder on Views with the name Components shows Components under Views', async ({ page }) => {
	// The demo site already has Components, so it is moved out of the way and the created one is removed before it comes back.
	await withoutFolders(['Components'], async () => {
		try {
			await login(page, admin);
			await openSettings(page);
			await clickTreeAction(page, 'Views', 'Create');
			await createFolder(page, 'Components');

			await expand(treeItem(page, 'Views'));
			await expect(treeItem(page, 'Components')).toBeVisible();
			expect(statSync(COMPONENTS).isDirectory()).toBe(true);
		} finally {
			rmSync(COMPONENTS, { recursive: true, force: true });
		}
	});
});

test('S4 AC1: POST folder answers 201 with a Location for the new folder', async ({ page }) => {
	await withoutFolders(['Components'], async () => {
		try {
			await login(page, admin);
			const response = await apiPostFolder(page, 'Components', null);
			expect(response.status()).toBe(201);
			expect(response.headers()['location']).toContain('Components');
			expect(statSync(COMPONENTS).isDirectory()).toBe(true);
		} finally {
			rmSync(COMPONENTS, { recursive: true, force: true });
		}
	});
});

test('R8: the Views root offers Create › Folder and no New file, and a folder offers both', async ({ page }) => {
	await login(page, admin);
	await openSettings(page);
	await clickTreeAction(page, 'Views', 'Create');
	await expect(page.getByRole('heading', { name: 'Create folder' })).toBeVisible();
	await page.getByRole('button', { name: 'Cancel' }).click();

	await expand(treeItem(page, 'Views'));
	await clickTreeAction(page, 'Shared', 'Create');
	await expect(page.getByRole('link', { name: 'New file' })).toBeVisible();
	await expect(page.getByRole('button', { name: /^Folder/ })).toBeVisible();
});

test('S4 AC2: creating the folder EditorTemplates in Shared shows it under Shared', async ({ page }) => {
	await login(page, admin);
	await openSettings(page);
	await expand(treeItem(page, 'Views'));
	await clickTreeAction(page, 'Shared', 'Create');
	await chooseFolder(page);
	await createFolder(page, 'EditorTemplates');

	await expand(treeItem(page, 'Shared'));
	await expect(treeItem(page, 'EditorTemplates')).toBeVisible();
	expect(statSync(EDITOR_TEMPLATES).isDirectory()).toBe(true);
});

test('S4 AC3: Delete folder on the empty Shared/EditorTemplates, once confirmed, removes it from the tree', async ({ page }) => {
	mkdirSync(EDITOR_TEMPLATES);
	await login(page, admin);
	await openSettings(page);
	await expand(treeItem(page, 'Views'));
	await expand(treeItem(page, 'Shared'));
	await clickTreeAction(page, 'EditorTemplates', 'Delete');
	await page.locator('umb-confirm-modal').getByRole('button', { name: 'Delete', exact: true }).click();

	await expect(treeItem(page, 'EditorTemplates')).toHaveCount(0);
	expect(existsSync(EDITOR_TEMPLATES)).toBe(false);
});

test('S4 AC3: DELETE folder answers 200 and removes the empty folder', async ({ page }) => {
	mkdirSync(EDITOR_TEMPLATES);
	await login(page, admin);
	expect((await apiDeleteFolder(page, 'Shared/EditorTemplates')).status()).toBe(200);
	expect(existsSync(EDITOR_TEMPLATES)).toBe(false);
});

test('S4 AC4: DELETE folder on Shared, which holds _Layout.cshtml, answers 400 NotEmpty and Shared stays', async ({ page }) => {
	await login(page, admin);
	const response = await apiDeleteFolder(page, 'Shared');
	expect(response.status()).toBe(400);
	expect(await response.json()).toMatchObject({ operationStatus: 'NotEmpty' });
	expect(readdirSync(SHARED)).toContain('_Layout.cshtml');
	expect(snapshotViews()).toEqual(snapshot);
});

test('S4 AC5: creating partials, Partials and PARTIALS at the Views root answers 400 NotAllowed and creates nothing', async ({ page }) => {
	await login(page, admin);
	for (const name of ['partials', 'Partials', 'PARTIALS']) {
		const response = await apiPostFolder(page, name, null);
		expect(response.status(), name).toBe(400);
		expect(await response.json(), name).toMatchObject({ operationStatus: 'NotAllowed' });
	}
	expect(viewsFolders()).toEqual(folders);
});
