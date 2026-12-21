import { expect, test, type Page } from '@playwright/test';
import { existsSync, rmSync } from 'node:fs';
import { API, VIEWS_DIR, admin, apiDeleteFolder, apiGet, apiGetFolder, apiPostFolder, LINK, createLink, hiddenPaths, isRefusedPath, login, restoreViews, snapshotViews, viewsFolders } from './helpers';

// These only call the API, so the admin logs in once for the file instead of once per test.
let page: Page;
let snapshot: ReturnType<typeof snapshotViews>;
let folders: string[];

test.beforeAll(async ({ browser }) => {
	snapshot = snapshotViews();
	folders = viewsFolders();
	page = await (await browser.newContext({ baseURL: process.env.URL, ignoreHTTPSErrors: true })).newPage();
	await login(page, admin);
});

// Puts back anything a write got through to, so one bypass can't break the tests after it.
test.afterAll(async () => {
	restoreViews(snapshot);
	viewsFolders()
		.filter((f) => !folders.includes(f))
		.forEach((f) => rmSync(f, { recursive: true, force: true }));
	await page.context().close();
});

const siteViews = VIEWS_DIR.replaceAll('\\', '/');

// The whole hiddenPaths list runs here once, the other endpoints take two cases each (views-file-paths.spec.ts, views-tree-paths.spec.ts).
// POST folder's parent shows ViewPath.Parse refuses a path (NotAllowed) and that the name-by-name walk finds no folder.
// File GET shows the walk finds no file either, which the parent's ParentNotFound can't tell from a path that resolves to a file.
// The HTTP client or Kestrel answers these before the endpoint is reached: dot segments are resolved in the URL and a NUL is a bad request.
const answeredBeforeTheEndpoint = ['.', '..', 'Shared/a\0b'];

for (const path of hiddenPaths) {
	const [status, operationStatus] = isRefusedPath(path) ? [400, 'NotAllowed'] : [400, 'ParentNotFound'];
	test(`R2: POST folder answers ${status} ${operationStatus} for the parent ${JSON.stringify(path)}, and file GET answers 404 NotFound`, async () => {
		const response = await apiPostFolder(page, 'Bypass', path);

		expect(response.status()).toBe(status);
		expect(await response.json()).toMatchObject({ operationStatus });

		const file = await apiGet(page, `${API}/${encodeURIComponent(path)}`);
		if (answeredBeforeTheEndpoint.includes(path)) return expect([400, 404]).toContain(file.status());

		// A missing route is a bare 404 too, so the body shows the endpoint answered.
		expect(file.status()).toBe(404);
		expect(await file.json()).toMatchObject({ operationStatus: 'NotFound' });
	});
}

// GET and DELETE take two paths each: Partials/blockgrid shows the parser refuses it first, a link in Views that the walk is asked (the link exists on disk, only the walk hides it, on every OS).
let removeLink: (() => void) | undefined;
test.describe('R2: a folder path the parser refuses, and a link only the walk hides', () => {
	test.beforeAll(() => {
		removeLink = createLink();
	});

	test.afterAll(() => removeLink?.());

	for (const path of ['Partials/blockgrid', LINK]) {
		test(`GET folder answers 404 NotFound for ${JSON.stringify(path)}`, async () => {
			const response = await apiGetFolder(page, path);
			expect(response.status()).toBe(404);
			expect(await response.json()).toMatchObject({ operationStatus: 'NotFound' });
		});

		// A refused spelling is 400, and any other hidden path is 404, so a delete never reaches Partials, which holds blockgrid.
		const [status, operationStatus] = isRefusedPath(path) ? [400, 'NotAllowed'] : [404, 'NotFound'];
		test(`DELETE folder answers ${status} ${operationStatus} for ${JSON.stringify(path)}`, async () => {
			const response = await apiDeleteFolder(page, path);
			expect(response.status()).toBe(status);
			expect(await response.json()).toMatchObject({ operationStatus });
		});
	}
});

// A name is one name: anything that reaches another folder, or names a stream or a drive, is refused whatever the parent.
// A trailing dot or space is out too: Windows drops it, so the folder made would not have the name asked for.
const badNames = [
	'../Partials/Bypass',
	'..\\Partials\\Bypass',
	'Partials/Bypass',
	'../Bypass',
	'..',
	'.',
	'',
	' ',
	'/Bypass',
	'\\Bypass',
	'a/Bypass',
	'a\\Bypass',
	'C:/Bypass',
	'C:Bypass',
	'Bypass:stream',
	'Bypass::$INDEX_ALLOCATION',
	'Bypass.',
	'Bypass ',
	'Bypass/',
	'Bypass\0',
	'Partials.',
	'Partials ',
	`${siteViews}/Bypass`,
];

// The name check runs before the parent is looked up, so the whole list runs under the root and two names under Shared show the parent changes nothing.
for (const [name, parent] of [...badNames.map((n) => [n, null] as const), ['../Partials/Bypass', 'Shared'], ['Bypass.', 'Shared']] as const) {
	test(`R2: POST folder answers 400 InvalidName for the name ${JSON.stringify(name)} under ${JSON.stringify(parent)}`, async () => {
		const response = await apiPostFolder(page, name, parent);
		expect(response.status()).toBe(400);
		expect(await response.json()).toMatchObject({ operationStatus: 'InvalidName' });
	});
}

// Any casing, and a name the tree hides (a file, a non-view file) is no reason to overwrite or fail with a 500.
test('R4: POST folder onto an existing folder or file name, in any casing, answers 400 AlreadyExists', async () => {
	for (const [name, parent] of [['shared', null], ['Shared', null], ['displaytemplates', 'Shared'], ['notes.txt', 'Shared'], ['_Layout.cshtml', 'Shared']] as const) {
		const response = await apiPostFolder(page, name, parent);
		expect(response.status(), name).toBe(400);
		expect(await response.json(), name).toMatchObject({ operationStatus: 'AlreadyExists' });
	}
});

// Spellings that name a shown folder: the answer holds only the real names.
for (const path of ['shared/', 'shared/displaytemplates']) {
	test(`R2: GET folder of ${JSON.stringify(path)} answers the real folder`, async () => {
		const response = await apiGetFolder(page, path);
		expect(response.status()).toBe(200);
		const real = path.toLowerCase().includes('displaytemplates') ? ['/Shared/DisplayTemplates', 'DisplayTemplates', '/Shared'] : ['/Shared', 'Shared', null];
		expect(await response.json()).toMatchObject({ path: real[0], name: real[1], parent: real[2] ? { path: real[2] } : null });
	});
}

test('R2: no refused folder call changed or added a file or a folder under Views', () => {
	expect(snapshotViews()).toEqual(snapshot);
	expect(viewsFolders()).toEqual(folders);
	expect(existsSync(VIEWS_DIR)).toBe(true);
});
