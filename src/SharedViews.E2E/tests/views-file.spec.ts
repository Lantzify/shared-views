import { expect, test, type Page } from '@playwright/test';
import { ApiHelpers } from '@umbraco-cms/acceptance-test-helpers';
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { API, LAYOUT, VIEWS_DIR, admin, apiGet, apiPut, expectEditorToContain, expand, login, openSettings, restoreViews, settingsUser, snapshotViews, treeItem, withLog } from './helpers';

// Saves a seeded view, so the file is put back whatever the test does.
async function withLayoutRestored(body: () => Promise<void>) {
	const original = readFileSync(LAYOUT);
	try {
		await body();
	} finally {
		writeFileSync(LAYOUT, original);
	}
}

async function openLayout(page: Page) {
	await openSettings(page);
	await expand(treeItem(page, 'Views'));
	await expand(treeItem(page, 'Shared'));
	await treeItem(page, '_Layout.cshtml').click();
	await expectEditorToContain(page, 'Shared Views demo');
}

// Puts the cursor in the <title> line (line 6) just before its closing tag, and adds the marker.
async function addToTitle(page: Page, marker: string) {
	await page.locator('umb-code-editor .view-lines').click();
	await page.keyboard.press('Control+Home');
	for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowDown');
	await page.keyboard.press('End');
	for (let i = 0; i < '</title>'.length; i++) await page.keyboard.press('ArrowLeft');
	await page.keyboard.type(` ${marker}`);
}

const save = (page: Page) => page.getByRole('button', { name: 'Save', exact: true }).click();

test('S1 AC9: a Partials path answers 404, written plainly or with ..', async ({ page }) => {
	await login(page, admin);
	for (const path of ['Partials/nav.cshtml', 'Shared/../Partials/nav.cshtml']) {
		const response = await apiGet(page, `${API}/${encodeURIComponent(path)}`);
		expect(response.status(), path).toBe(404);
		expect(await response.json(), path).toMatchObject({ operationStatus: 'NotFound' });
	}
});

test('S1 AC10: a root file and a path outside Views answer 404', async ({ page }) => {
	await login(page, admin);
	for (const path of ['_ViewImports.cshtml', 'Shared/../../appsettings.json']) {
		const response = await apiGet(page, `${API}/${encodeURIComponent(path)}`);
		expect(response.status(), path).toBe(404);
		expect(await response.json(), path).toMatchObject({ operationStatus: 'NotFound' });
	}
});

test('S2 AC1: clicking _Layout.cshtml opens it in the editor with the breadcrumb Views / Shared / _Layout.cshtml', async ({ page }) => {
	await login(page, admin);
	await openLayout(page);
	await expect(page.locator('umb-code-editor .view-lines')).toContainText('<title>Shared Views demo</title>');
	await expect(page.locator('umb-workspace-breadcrumb uui-breadcrumb-item')).toHaveText(['Views', 'Shared', '_Layout.cshtml']);
});

test('S2 AC2: Save on a changed file shows the Saved toast', async ({ page }) => {
	await withLayoutRestored(async () => {
		await login(page, admin);
		await openLayout(page);
		await addToTitle(page, 'ac2');
		await save(page);
		await expect(page.locator('uui-toast-notification').filter({ hasText: /^\s*Saved\s*$/ })).toBeVisible();
	});
});

test('S2 AC3: the saved line is on disk', async ({ page }) => {
	await withLayoutRestored(async () => {
		await login(page, admin);
		await openLayout(page);
		await addToTitle(page, 'ac3');
		await save(page);
		await expect(page.locator('uui-toast-notification').filter({ hasText: /^\s*Saved\s*$/ })).toBeVisible();
		expect(readFileSync(LAYOUT, 'utf8')).toContain('<title>Shared Views demo ac3</title>');
	});
});

test('S2 AC4: a front-end page using _Layout.cshtml shows the saved change with no restart', async ({ page }) => {
	test.setTimeout(90_000);
	const name = 'SharedViewsE2E';
	const api = new ApiHelpers(page);
	const removeFixture = async () => {
		await api.document.ensureNameNotExists(name);
		await api.documentType.ensureNameNotExists(name);
		await api.template.ensureNameNotExists(name);
	};
	await login(page, admin);
	await removeFixture();
	try {
		const templateId = await api.template.create(
			name,
			name,
			'@inherits Umbraco.Cms.Web.Common.Views.UmbracoViewPage\n@{ Layout = "~/Views/Shared/_Layout.cshtml"; }\n<h1>E2E</h1>',
		);
		const documentTypeId = await api.documentType.createDocumentTypeWithAllowedTemplate(name, templateId, true);
		await api.document.publish(await api.document.createDocumentWithTemplate(name, documentTypeId, templateId));
		expect(await (await page.request.get('/')).text()).toContain('<title>Shared Views demo</title>');

		await withLayoutRestored(async () => {
			await openLayout(page);
			await addToTitle(page, 'ac4');
			await save(page);
			await expect(page.locator('uui-toast-notification').filter({ hasText: /^\s*Saved\s*$/ })).toBeVisible();
			await expect.poll(async () => (await page.request.get('/')).text(), { timeout: 30_000 }).toContain('<title>Shared Views demo ac4</title>');
		});
	} finally {
		await removeFixture();
	}
});

function auditEntries(comment: string) {
	return withLog(
		(db) =>
			db
				.prepare('select l.id, l.entityType, u.userEmail from umbracoLog l left join umbracoUser u on u.id = l.userId where l.logComment = ? order by l.id')
				.all(comment) as { id: number; entityType: string; userEmail: string }[],
	);
}

test('S2 AC5: the audit log has an entry with the user and Shared/_Layout.cshtml', async ({ page }) => {
	await withLayoutRestored(async () => {
		const before = auditEntries('Shared/_Layout.cshtml').length;
		await login(page, settingsUser);
		await openLayout(page);
		await addToTitle(page, 'ac5');
		await save(page);
		await expect(page.locator('uui-toast-notification').filter({ hasText: /^\s*Saved\s*$/ })).toBeVisible();

		const added = auditEntries('Shared/_Layout.cshtml').slice(before);
		expect(added).toEqual([expect.objectContaining({ entityType: 'ViewFile', userEmail: settingsUser.email })]);
	});
});

test('S2 AC6: the query builder snippet lands at the cursor on line 3', async ({ page }) => {
	await login(page, admin);
	await openLayout(page);
	await page.locator('umb-code-editor .view-lines').click();
	await page.keyboard.press('Control+Home');
	await page.keyboard.press('ArrowDown');
	await page.keyboard.press('ArrowDown');
	await page.keyboard.press('Home');

	await page.getByRole('button', { name: 'Query builder' }).click();
	const queryBlock = page.locator('umb-code-block');
	await expect(queryBlock).toContainText('Umbraco.');
	// The snippet puts the built query on `var selection = …;`, and the code editor indents its continuation lines its own way.
	const built = `var selection = ${(await queryBlock.textContent())!.trim()};`.split(/\r?\n/).map((line) => line.trim());
	await page.getByRole('button', { name: 'Submit' }).click();

	await expectEditorToContain(page, built[0]);
	// The snippet starts with a newline, so line 3 is blank and `@{` is on line 4, ahead of the old line 3.
	const lines = await page.locator('umb-code-editor .view-line').evaluateAll((els) =>
		els
			.sort((a, b) => parseFloat((a as HTMLElement).style.top) - parseFloat((b as HTMLElement).style.top))
			.map((el) => (el as HTMLElement).innerText.replace(/\u00a0/g, ' ')),
	);
	expect(lines.slice(0, 2)).toEqual(['@inherits Umbraco.Cms.Web.Common.Views.UmbracoViewPage', '<!DOCTYPE html>']);
	expect(lines[3]).toBe('@{');
	expect(lines.slice(4, 4 + built.length).map((line) => line.trim())).toEqual(built);
	expect(lines.indexOf('<html lang="en">')).toBeGreaterThan(4);
});

test('S2 AC7: Save on a file deleted meanwhile shows the CMS error toast', async ({ page }) => {
	const moved = `${LAYOUT}.moved`;
	await login(page, admin);
	await openLayout(page);
	await addToTitle(page, 'ac7');
	renameSync(LAYOUT, moved);
	try {
		await save(page);
		await expect(page.locator('uui-toast-notification[color="danger"]').getByText('View not found', { exact: true })).toBeVisible();
	} finally {
		renameSync(moved, LAYOUT);
	}
});

test('S2 AC8: a write to a Partials path through .. answers 400 NotAllowed and leaves the file unchanged', async ({ page }) => {
	const nav = join(VIEWS_DIR, 'Partials', 'nav.cshtml');
	const before = readFileSync(nav);
	const snapshot = snapshotViews();
	try {
		await login(page, admin);
		const response = await apiPut(page, `${API}/${encodeURIComponent('Shared/../Partials/nav.cshtml')}`, 'changed');
		expect(response.status()).toBe(400);
		expect(await response.json()).toMatchObject({ operationStatus: 'NotAllowed' });
		expect(readFileSync(nav)).toEqual(before);
	} finally {
		restoreViews(snapshot);
	}
});
