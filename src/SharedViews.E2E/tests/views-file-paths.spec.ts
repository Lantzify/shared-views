import { expect, test, type Page } from '@playwright/test';
import { API, VIEWS_DIR, admin, apiDelete, apiGetAs, apiPost, apiPut, apiRename, hiddenPaths, isRefusedPath, login, restoreViews, snapshotViews } from './helpers';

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

// The HTTP client or Kestrel answers these before the endpoint is reached: dot segments are resolved in the URL and a NUL is a bad request.
const answeredBeforeTheEndpoint = ['.', '..', 'Shared/a\0b'];

for (const path of hiddenPaths) {
	const url = `${API}/${encodeURIComponent(path)}`;
	const early = answeredBeforeTheEndpoint.includes(path);

	test(`R2: GET answers 404 NotFound for ${JSON.stringify(path)}`, async () => {
		const response = await apiGetAs(page, url, admin);
		if (early) return expect([400, 404]).toContain(response.status());

		// A missing route is a bare 404 too, so the body shows the endpoint answered.
		expect(response.status()).toBe(404);
		expect(await response.json()).toMatchObject({ operationStatus: 'NotFound' });
	});

	// A refused spelling is 400. Any other hidden path is 404 whether it exists or not (a Partials file by another spelling, a link), so a write never says what is on disk.
	const [status, operationStatus] = isRefusedPath(path) ? [400, 'NotAllowed'] : [404, 'NotFound'];
	test(`R2: PUT answers ${status} ${operationStatus} for ${JSON.stringify(path)}`, async () => {
		const response = await apiPut(page, url, 'changed');
		if (early) return expect([400, 404]).toContain(response.status());

		expect(response.status()).toBe(status);
		expect(await response.json()).toMatchObject({ operationStatus });
	});

	test(`R2: DELETE answers ${status} ${operationStatus} for ${JSON.stringify(path)}`, async () => {
		const response = await apiDelete(page, path);
		if (early) return expect([400, 404]).toContain(response.status());

		expect(response.status()).toBe(status);
		expect(await response.json()).toMatchObject({ operationStatus });
	});

	test(`R2: rename answers ${status} ${operationStatus} for ${JSON.stringify(path)}`, async () => {
		const response = await apiRename(page, path, 'Renamed.cshtml');
		if (early) return expect([400, 404]).toContain(response.status());

		expect(response.status()).toBe(status);
		expect(await response.json()).toMatchObject({ operationStatus });
	});

	// A parent that is refused is NotAllowed, and any other that is not a visible folder is ParentNotFound, so a create reveals nothing about what is on disk.
	const [createStatus, createOperationStatus] = isRefusedPath(path) ? [400, 'NotAllowed'] : [400, 'ParentNotFound'];
	test(`R2: POST answers ${createStatus} ${createOperationStatus} for the parent ${JSON.stringify(path)}`, async () => {
		const response = await apiPost(page, 'Bypass.cshtml', path, 'created');
		if (early) return expect([400, 404]).toContain(response.status());

		expect(response.status()).toBe(createStatus);
		expect(await response.json()).toMatchObject({ operationStatus: createOperationStatus });
	});
}

// A name is one name: anything that reaches another folder, or names a stream or a drive, is refused whatever the parent.
const badNames = [
	'../Partials/Bypass.cshtml',
	'..\\Partials\\Bypass.cshtml',
	'Partials/Bypass.cshtml',
	'../Bypass.cshtml',
	'..',
	'.',
	'',
	' ',
	'/Bypass.cshtml',
	'\\Bypass.cshtml',
	'a/Bypass.cshtml',
	'a\\Bypass.cshtml',
	'C:/Bypass.cshtml',
	'C:Bypass.cshtml',
	'Bypass.cshtml:stream',
	'Bypass.cshtml::$DATA',
	'Bypass.cshtml.',
	'Bypass.cshtml ',
	'Bypass.cshtml/',
	'Bypass.cshtml\0',
	'Bypass.txt',
	'Bypass',
	`${siteViews}/Bypass.cshtml`,
];

for (const name of badNames) {
	test(`R2: POST answers 400 for the name ${JSON.stringify(name)}`, async () => {
		const response = await apiPost(page, name, 'Shared', 'created');
		expect(response.status()).toBe(400);
		expect(await response.json()).toMatchObject({ operationStatus: expect.stringMatching(/^(InvalidName|InvalidFileExtension)$/) });
	});

	test(`R2: rename answers 400 for the new name ${JSON.stringify(name)}`, async () => {
		const response = await apiRename(page, 'Shared/Error.cshtml', name);
		expect(response.status()).toBe(400);
		expect(await response.json()).toMatchObject({ operationStatus: expect.stringMatching(/^(InvalidName|InvalidFileExtension)$/) });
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
