import { expect, test, type Page } from '@playwright/test';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
	API,
	SHARED,
	admin,
	apiDelete,
	apiGet,
	apiPost,
	apiRename,
	clickTreeAction,
	expand,
	expectEditorToContain,
	lastAuditId,
	login,
	openSettings,
	restoreViews,
	snapshotViews,
	treeItem,
	viewAuditEntriesAfter,
} from './helpers';

const FOOTER = join(SHARED, 'Footer.cshtml');
const SITE_FOOTER = join(SHARED, 'SiteFooter.cshtml');
let snapshot: ReturnType<typeof snapshotViews>;

// A test that creates or renames files leaves nothing behind, whatever it does.
test.beforeEach(() => {
	snapshot = snapshotViews();
});
test.afterEach(() => {
	restoreViews(snapshot);
	[FOOTER, SITE_FOOTER].forEach((file) => rmSync(file, { force: true }));
});

const toast = (page: Page) => page.locator('uui-toast-notification');
const nameInput = (page: Page) => page.locator('umb-workspace-header-name-editable uui-input input');
const save = (page: Page) => page.getByRole('button', { name: 'Save', exact: true }).click();

async function openShared(page: Page) {
	await openSettings(page);
	await expand(treeItem(page, 'Views'));
	await expand(treeItem(page, 'Shared'));
}

test('S3 AC1: Create › New file with the name Footer saves Shared/Footer.cshtml, shows it in the tree and opens it at its URL', async ({ page }) => {
	await login(page, admin);
	await openShared(page);
	await clickTreeAction(page, 'Shared', 'Create');
	await page.getByRole('link', { name: 'New file' }).click();
	await nameInput(page).fill('Footer');
	await save(page);

	await expect(treeItem(page, 'Footer.cshtml')).toBeVisible();
	expect(existsSync(FOOTER)).toBe(true);
	await expect(page).toHaveURL(/\/workspace\/shared-views-file\/edit\/.*Footer%25dot%25cshtml/);
});

test('S3 AC1: POST answers 201 with a Location for the new file, and the file holds the posted content', async ({ page }) => {
	await login(page, admin);
	const response = await apiPost(page, 'Footer.cshtml', 'Shared', '<footer>hi</footer>');
	expect(response.status()).toBe(201);
	expect(response.headers()['location']).toContain('Footer.cshtml');
	expect(readFileSync(FOOTER, 'utf8')).toContain('<footer>hi</footer>');
});

test('S3 AC2: renaming the open Footer to SiteFooter shows SiteFooter.cshtml in the tree and moves the editor to its URL', async ({ page }) => {
	writeFileSync(FOOTER, '<footer>hi</footer>');
	await login(page, admin);
	await openShared(page);
	await treeItem(page, 'Footer.cshtml').click();
	await expectEditorToContain(page, '<footer>hi</footer>');
	await page.locator('umb-workspace-entity-action-menu #action-menu, umb-workspace-entity-action-menu uui-button').first().click();
	await page.locator('umb-entity-action-list uui-menu-item[label^="Rename"]').click();
	// The dialog fills in the current name once it has loaded the item, so typing waits for it.
	const newName = page.getByRole('textbox', { name: 'Enter new name...' });
	await expect(newName).toHaveValue('Footer.cshtml');
	await newName.fill('SiteFooter');
	await page.getByRole('button', { name: 'Rename', exact: true }).click();

	await expect(treeItem(page, 'SiteFooter.cshtml')).toBeVisible();
	await expect(treeItem(page, 'Footer.cshtml')).toHaveCount(0);
	await expect(page).toHaveURL(/\/edit\/.*SiteFooter%25dot%25cshtml/);
	expect(existsSync(SITE_FOOTER)).toBe(true);
});

test('S3 AC2: PUT rename answers 201 with the new Location and keeps the content', async ({ page }) => {
	writeFileSync(FOOTER, '<footer>hi</footer>');
	await login(page, admin);
	const response = await apiRename(page, 'Shared/Footer.cshtml', 'SiteFooter.cshtml');
	expect(response.status()).toBe(201);
	expect(response.headers()['location']).toContain('SiteFooter.cshtml');
	expect(existsSync(FOOTER)).toBe(false);
	expect(readFileSync(SITE_FOOTER, 'utf8')).toContain('<footer>hi</footer>');
});

test('S3 AC3: Delete on SiteFooter, once confirmed, removes it from the tree', async ({ page }) => {
	writeFileSync(SITE_FOOTER, '<footer>hi</footer>');
	await login(page, admin);
	await openShared(page);
	await clickTreeAction(page, 'SiteFooter.cshtml', 'Delete');
	await page.locator('umb-confirm-modal').getByRole('button', { name: 'Delete', exact: true }).click();

	await expect(treeItem(page, 'SiteFooter.cshtml')).toHaveCount(0);
	expect(existsSync(SITE_FOOTER)).toBe(false);
});

test('S3 AC3: DELETE answers 200 and removes the file', async ({ page }) => {
	writeFileSync(SITE_FOOTER, '<footer>hi</footer>');
	await login(page, admin);
	expect((await apiDelete(page, 'Shared/SiteFooter.cshtml')).status()).toBe(200);
	expect(existsSync(SITE_FOOTER)).toBe(false);
});

test('S3 AC4: create, rename and delete each add one audit entry with the user and the path', async ({ page }) => {
	await login(page, admin);
	const before = lastAuditId();
	expect((await apiPost(page, 'Footer.cshtml', 'Shared')).status()).toBe(201);
	expect((await apiRename(page, 'Shared/Footer.cshtml', 'SiteFooter.cshtml')).status()).toBe(201);
	expect((await apiDelete(page, 'Shared/SiteFooter.cshtml')).status()).toBe(200);

	expect(viewAuditEntriesAfter(before)).toEqual([
		{ logHeader: 'Save', logComment: 'Shared/Footer.cshtml', userEmail: admin.email },
		{ logHeader: 'Save', logComment: 'Shared/Footer.cshtml -> Shared/SiteFooter.cshtml', userEmail: admin.email },
		{ logHeader: 'Delete', logComment: 'Shared/SiteFooter.cshtml', userEmail: admin.email },
	]);
});

test('S3 AC5: creating footer in Shared when Footer.cshtml exists shows a toast that the file already exists', async ({ page }) => {
	writeFileSync(FOOTER, '<footer>hi</footer>');
	await login(page, admin);
	await openShared(page);
	await clickTreeAction(page, 'Shared', 'Create');
	await page.getByRole('link', { name: 'New file' }).click();
	await nameInput(page).fill('footer');
	await save(page);

	await expect(toast(page).filter({ hasText: /already exists/i })).toBeVisible();
});

test('S3 AC6: a create onto an existing name answers 400 AlreadyExists and leaves the content unchanged', async ({ page }) => {
	writeFileSync(FOOTER, 'original');
	await login(page, admin);
	const response = await apiPost(page, 'footer.cshtml', 'Shared', 'overwritten');
	expect(response.status()).toBe(400);
	expect(await response.json()).toMatchObject({ operationStatus: 'AlreadyExists' });

	const read = await apiGet(page, `${API}/${encodeURIComponent('Shared/Footer.cshtml')}`);
	expect((await read.json()).content).toBe('original');
	expect(readFileSync(FOOTER, 'utf8')).toBe('original');
});

test('S3 AC7: creating notes.txt answers 400 InvalidFileExtension and writes nothing', async ({ page }) => {
	await login(page, admin);
	const response = await apiPost(page, 'notes.txt', 'Shared', 'x');
	expect(response.status()).toBe(400);
	expect(await response.json()).toMatchObject({ operationStatus: 'InvalidFileExtension' });
	expect(snapshotViews()).toEqual(snapshot);
});

test('S3 AC8: creating bad:name.cshtml answers 400 InvalidName and writes nothing', async ({ page }) => {
	await login(page, admin);
	const response = await apiPost(page, 'bad:name.cshtml', 'Shared', 'x');
	expect(response.status()).toBe(400);
	expect(await response.json()).toMatchObject({ operationStatus: 'InvalidName' });
	expect(snapshotViews()).toEqual(snapshot);
});

test('S3 AC9: creating _ViewStart.cshtml with no parent answers 400 NotAllowed and writes nothing', async ({ page }) => {
	await login(page, admin);
	const response = await apiPost(page, '_ViewStart.cshtml', null);
	expect(response.status()).toBe(400);
	expect(await response.json()).toMatchObject({ operationStatus: 'NotAllowed' });
	expect(snapshotViews()).toEqual(snapshot);
});

test('S3 AC9: creating a file at the Views root through a root parent answers 400 NotAllowed', async ({ page }) => {
	await login(page, admin);
	for (const parent of ['', '/', '\\']) {
		const response = await apiPost(page, '_ViewStart.cshtml', parent);
		expect(response.status(), JSON.stringify(parent)).toBe(400);
		expect(await response.json(), JSON.stringify(parent)).toMatchObject({ operationStatus: 'NotAllowed' });
	}
	expect(snapshotViews()).toEqual(snapshot);
});

test('R3: renaming to a name with another extension answers 400 InvalidFileExtension and keeps the file', async ({ page }) => {
	writeFileSync(FOOTER, 'x');
	await login(page, admin);
	const response = await apiRename(page, 'Shared/Footer.cshtml', 'Footer.txt');
	expect(response.status()).toBe(400);
	expect(await response.json()).toMatchObject({ operationStatus: 'InvalidFileExtension' });
	expect(readFileSync(FOOTER, 'utf8')).toBe('x');
});

test('R4: renaming onto an existing name in any casing answers 400 AlreadyExists and changes nothing', async ({ page }) => {
	writeFileSync(FOOTER, 'footer');
	await login(page, admin);
	const response = await apiRename(page, 'Shared/Footer.cshtml', 'error.CSHTML');
	expect(response.status()).toBe(400);
	expect(await response.json()).toMatchObject({ operationStatus: 'AlreadyExists' });
	expect(snapshotViews()).toEqual(new Map([...snapshot, [FOOTER, Buffer.from('footer')]]));
});

test('R2: GET item answers the name and parent of a view, and leaves out paths that are not visible', async ({ page }) => {
	await login(page, admin);
	const query = ['Shared/_Layout.cshtml', 'Shared', 'Partials/nav.cshtml', 'Shared/missing.cshtml'].map((p) => `path=${encodeURIComponent(p)}`).join('&');
	const response = await apiGet(page, `${API}/item?${query}`);
	expect(response.status()).toBe(200);
	const items = await response.json();
	expect(items).toHaveLength(2);
	expect(items).toEqual(
		expect.arrayContaining([
			expect.objectContaining({ path: '/Shared/_Layout.cshtml', name: '_Layout.cshtml', isFolder: false, parent: { path: '/Shared' } }),
			expect.objectContaining({ path: '/Shared', name: 'Shared', isFolder: true, parent: null }),
		]),
	);
});
