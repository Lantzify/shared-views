import { expect, test, type Page } from '@playwright/test';
import { existsSync, rmSync } from 'node:fs';
import { VIEWS_DIR, admin, apiDeleteFolder, apiGetFolder, apiPostFolder, hiddenPaths, isRefusedPath, login, restoreViews, snapshotViews, viewsFolders } from './helpers';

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

// Folder create is the endpoint where a refusal matters most, so its parent takes the whole list of T1 paths.
// GET and DELETE take two paths each: Partials. shows the name-by-name walk, Partials/blockgrid only that the parser refuses it first.
for (const path of hiddenPaths) {
	const [status, operationStatus] = isRefusedPath(path) ? [400, 'NotAllowed'] : [400, 'ParentNotFound'];
	test(`R2: POST folder answers ${status} ${operationStatus} for the parent ${JSON.stringify(path)}`, async () => {
		const response = await apiPostFolder(page, 'Bypass', path);

		expect(response.status()).toBe(status);
		expect(await response.json()).toMatchObject({ operationStatus });
	});
}

// 'Partials.' is well formed, so only the walk can hide it (Windows drops the dot): the parser refuses 'Partials/blockgrid' before the walk runs.
for (const path of ['Partials/blockgrid', 'Partials.']) {
	test(`R2: GET folder answers 404 NotFound for ${JSON.stringify(path)}`, async () => {
		const response = await apiGetFolder(page, path);
		expect(response.status()).toBe(404);
		expect(await response.json()).toMatchObject({ operationStatus: 'NotFound' });
	});

	// A refused spelling is 400, and any other hidden path is 404, so a delete never reaches Partials, which holds blockgrid.
	const [status, operationStatus] = isRefusedPath(path) ? [400, 'NotAllowed'] : [404, 'NotFound'];
	test(`R2: DELETE folder answers ${status} ${operationStatus} for ${JSON.stringify(path)}`, async () => {
		const response = await apiDeleteFolder(page, path);
		expect(response.status()).toBe(status);
		expect(await response.json()).toMatchObject({ operationStatus });
	});
}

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

for (const name of badNames) {
	for (const parent of [null, 'Shared']) {
		test(`R2: POST folder answers 400 InvalidName for the name ${JSON.stringify(name)} under ${JSON.stringify(parent)}`, async () => {
			const response = await apiPostFolder(page, name, parent);
			expect(response.status()).toBe(400);
			expect(await response.json()).toMatchObject({ operationStatus: 'InvalidName' });
		});
	}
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
