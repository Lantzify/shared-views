import { expect, test, type Page } from '@playwright/test';
import { API, LINK, LINK_FILE, VIEWS_DIR, admin, apiDelete, apiGetAs, apiPost, apiPut, apiRename, createLink, login, restoreViews, snapshotViews } from './helpers';

// These only call the API, so the admin logs in once for the file instead of once per test.
let page: Page;
let snapshot: ReturnType<typeof snapshotViews>;

test.beforeAll(async ({ browser }) => {
	snapshot = snapshotViews();
	page = await (await browser.newContext({ baseURL: process.env.URL, ignoreHTTPSErrors: true })).newPage();
	await login(page, admin);
});

// Puts back anything a write got through to, so one bypass can't break the tests after it.
test.afterAll(async () => {
	restoreViews(snapshot);
	await page.context().close();
});

const siteViews = VIEWS_DIR.replaceAll('\\', '/');

// Each endpoint here takes two cases: Partials/nav.cshtml is refused by ViewPath.Parse (GET hides that as a 404, the others answer 400), and a link in Views shows the walk is asked, since the link exists on disk and only the walk hides it.
let removeLink: (() => void) | undefined;
test.describe('R2: a path the parser refuses, and a link only the walk hides', () => {
	test.beforeAll(() => {
		removeLink = createLink();
	});

	test.afterAll(() => removeLink?.());

	const refused = 'Partials/nav.cshtml';
	const url = (path: string) => `${API}/${encodeURIComponent(path)}`;

	for (const [path, status, operationStatus] of [[refused, 400, 'NotAllowed'], [LINK_FILE, 404, 'NotFound']] as const) {
		test(`GET answers 404 NotFound for ${JSON.stringify(path)}`, async () => {
			const response = await apiGetAs(page, url(path), admin);
			expect(response.status()).toBe(404);
			expect(await response.json()).toMatchObject({ operationStatus: 'NotFound' });
		});

		test(`PUT answers ${status} ${operationStatus} for ${JSON.stringify(path)}`, async () => {
			const response = await apiPut(page, url(path), 'changed');
			expect(response.status()).toBe(status);
			expect(await response.json()).toMatchObject({ operationStatus });
		});

		test(`DELETE answers ${status} ${operationStatus} for ${JSON.stringify(path)}`, async () => {
			const response = await apiDelete(page, path);
			expect(response.status()).toBe(status);
			expect(await response.json()).toMatchObject({ operationStatus });
		});

		test(`rename answers ${status} ${operationStatus} for ${JSON.stringify(path)}`, async () => {
			const response = await apiRename(page, path, 'Renamed.cshtml');
			expect(response.status()).toBe(status);
			expect(await response.json()).toMatchObject({ operationStatus });
		});
	}

	// A parent that is refused is NotAllowed, and any other that is not a visible folder is ParentNotFound, so a create reveals nothing about what is on disk.
	for (const [parent, operationStatus] of [['Partials/blockgrid', 'NotAllowed'], [LINK, 'ParentNotFound']] as const) {
		test(`POST answers 400 ${operationStatus} for the parent ${JSON.stringify(parent)}`, async () => {
			const response = await apiPost(page, 'Bypass.cshtml', parent, 'created');
			expect(response.status()).toBe(400);
			expect(await response.json()).toMatchObject({ operationStatus });
		});
	}
});

// A name is one name: anything that reaches another folder, or names a stream or a drive, is refused whatever the parent.
const badNames: [string, string][] = [
	['../Partials/Bypass.cshtml', 'InvalidName'],
	['..\\Partials\\Bypass.cshtml', 'InvalidName'],
	['Partials/Bypass.cshtml', 'InvalidName'],
	['../Bypass.cshtml', 'InvalidName'],
	['..', 'InvalidName'],
	['.', 'InvalidName'],
	['', 'InvalidName'],
	[' ', 'InvalidName'],
	['/Bypass.cshtml', 'InvalidName'],
	['\\Bypass.cshtml', 'InvalidName'],
	['a/Bypass.cshtml', 'InvalidName'],
	['a\\Bypass.cshtml', 'InvalidName'],
	['C:/Bypass.cshtml', 'InvalidName'],
	['C:Bypass.cshtml', 'InvalidName'],
	['Bypass.cshtml:stream', 'InvalidName'],
	['Bypass.cshtml::$DATA', 'InvalidName'],
	['Bypass.cshtml.', 'InvalidName'],
	['Bypass.cshtml ', 'InvalidName'],
	['Bypass.cshtml/', 'InvalidName'],
	['Bypass.cshtml\0', 'InvalidName'],
	['Bypass.txt', 'InvalidFileExtension'],
	['Bypass', 'InvalidFileExtension'],
	['Partials', 'InvalidFileExtension'],
	[`${siteViews}/Bypass.cshtml`, 'InvalidName'],
];

for (const [name, operationStatus] of badNames) {
	test(`R2: POST answers 400 for the name ${JSON.stringify(name)}`, async () => {
		const response = await apiPost(page, name, 'Shared', 'created');
		expect(response.status()).toBe(400);
		expect(await response.json()).toMatchObject({ operationStatus });
	});
}

// Rename shares the name check with create, so two names show it asks: one that is not one name, one that is not a view.
for (const [name, operationStatus] of [['../Partials/Bypass.cshtml', 'InvalidName'], ['Bypass.txt', 'InvalidFileExtension']] as const) {
	test(`R2: rename answers 400 for the new name ${JSON.stringify(name)}`, async () => {
		const response = await apiRename(page, 'Shared/Error.cshtml', name);
		expect(response.status()).toBe(400);
		expect(await response.json()).toMatchObject({ operationStatus });
	});
}

// Spellings that name a shown file: the answer holds only the real names.
for (const path of ['Shared/_Layout.cshtml', 'shared/_layout.CSHTML', '/Shared/_Layout.cshtml', '\\Shared\\_Layout.cshtml', 'Shared\\_Layout.cshtml']) {
	test(`R2: GET of ${JSON.stringify(path)} answers the real file`, async () => {
		const response = await apiGetAs(page, `${API}/${encodeURIComponent(path)}`, admin);
		expect(response.status()).toBe(200);
		expect(await response.json()).toMatchObject({
			path: '/Shared/_Layout.cshtml',
			name: '_Layout.cshtml',
			parent: { path: '/Shared' },
			content: expect.stringContaining('Shared Views demo'),
		});
	});
}

test('R2: no refused write changed or added a file under Views', () => {
	expect(snapshotViews()).toEqual(snapshot);
});
