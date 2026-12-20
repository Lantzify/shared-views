import { expect, test, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, rmdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { API, VIEWS_DIR, admin, apiGetAs, login } from './helpers';

// These only call the API, so the admin logs in once for the file instead of once per test.
let page: Page;

test.beforeAll(async ({ browser }) => {
	page = await (await browser.newContext({ baseURL: process.env.URL, ignoreHTTPSErrors: true })).newPage();
	await login(page, admin);
});

test.afterAll(() => page.context().close());

const getAsAdmin = (path: string) => apiGetAs(page, path, admin);

const siteViews = VIEWS_DIR.replaceAll('\\', '/');

// Not visible to the tree: ancestors and siblings answer 404, children answers an empty list.
const hiddenPaths = [
	// Partials and the Views root files, in every spelling
	'Partials',
	'partials',
	'PARTIALS',
	'/Partials',
	'\\Partials',
	'Partials/',
	'Partials/blockgrid',
	'Partials/blockgrid/default.cshtml',
	'Partials/nav.cshtml',
	'partials/nav.cshtml',
	'PARTIALS\\nav.cshtml',
	'/Partials/nav.cshtml',
	'/partials/blockgrid/default.cshtml',
	'Partials./nav.cshtml',
	'Partials /nav.cshtml',
	'/Partials.../nav.cshtml',
	'/Partials ./blockgrid',
	'Partials.',
	'Partials ',
	'PARTIA~1',
	'PARTIA~1/nav.cshtml',
	'Partials::$INDEX_ALLOCATION',
	'Partials::$INDEX_ALLOCATION/nav.cshtml',
	'Partials:$I30:$INDEX_ALLOCATION',
	'Partials:$I30:$INDEX_ALLOCATION/nav.cshtml',
	'Shared::$INDEX_ALLOCATION',
	'Shared/_Layout.cshtml::$DATA',
	'Home.cshtml',
	'/Home.cshtml',
	'_ViewImports.cshtml',
	'/_ViewImports.cshtml',
	'./Home.cshtml',
	// a leading Views, which is not a folder under Views
	'Views',
	'/views/Shared',
	'Views/Shared',
	'Views/Partials',
	'Views/Partials/nav.cshtml',
	'/views/partials/nav.cshtml',
	'/VIEWS/Partials/nav.cshtml',
	'Views/Home.cshtml',
	'/views/Home.cshtml',
	'Views./Shared/_Layout.cshtml',
	'/Views/Views/Shared/_Layout.cshtml',
	'/Views/Shared/_Layout.cshtml',
	'Views /Shared/_Layout.cshtml',
	'Views../Shared',
	// dot segments
	'.',
	'..',
	'...',
	'/..',
	'../Views',
	'../appsettings.json',
	'Views/..',
	'Views/../appsettings.json',
	'/Views/../appsettings.json',
	'Shared/..',
	'Shared/../..',
	'Shared/../../appsettings.json',
	'Shared/../Partials/nav.cshtml',
	'Shared/..\\partials/nav.cshtml',
	'./Partials/nav.cshtml',
	'Shared/../Home.cshtml.',
	'Shared/../_ViewImports.cshtml',
	'Shared/../Views/Shared/_Layout.cshtml',
	'Shared/../../Views/Shared/_Layout.cshtml',
	'../Views/Shared/_Layout.cshtml',
	'Shared/./_Layout.cshtml',
	'./Shared/_Layout.cshtml',
	'Shared/DisplayTemplates/../_Layout.cshtml',
	'Shared/../Components/Default.cshtml',
	// drives, UNC and device paths, the site's own absolute path
	'C:/Windows',
	'C:/Windows/win.cshtml',
	'./C:/Windows',
	'\\\\.\\C:\\Windows\\win.cshtml',
	'Shared/../C:/Windows/win.cshtml',
	`./${siteViews}/Partials/nav.cshtml`,
	`${siteViews}/Partials/nav.cshtml`,
	`${siteViews}/Shared/_Layout.cshtml`,
	`./${siteViews}/Shared/_Layout.cshtml`,
	// empty names
	'Shared//',
	'Shared//_Layout.cshtml',
	'//Shared',
	// control characters
	'Shared/a\0b',
	// entries that don't exist or aren't views
	'Shared/missing.cshtml',
	'Shared/notes.txt',
];

for (const path of hiddenPaths) {
	for (const [endpoint, query] of [
		['ancestors', `descendantPath=${encodeURIComponent(path)}`],
		['siblings', `path=${encodeURIComponent(path)}&before=1&after=1`],
	]) {
		test(`R2: tree ${endpoint} answers 404 for ${JSON.stringify(path)}`, async () => {
			expect((await getAsAdmin(`${API}/tree/${endpoint}?${query}`)).status()).toBe(404);
		});
	}

	test(`R2: tree children answers no items for ${JSON.stringify(path)}`, async () => {
		const response = await getAsAdmin(`${API}/tree/children?parentPath=${encodeURIComponent(path)}`);
		expect(response.status()).toBe(200);
		expect(await response.json()).toMatchObject({ total: 0, items: [] });
	});
}

// Spellings that name a shown file or folder: the answer holds only the real names.
const shownSpellings: [string, string[]][] = [
	['Shared/_Layout.cshtml', ['Shared', '_Layout.cshtml']],
	['shared/_layout.CSHTML', ['Shared', '_Layout.cshtml']],
	['/Shared/_Layout.cshtml', ['Shared', '_Layout.cshtml']],
	['\\Shared\\_Layout.cshtml', ['Shared', '_Layout.cshtml']],
	['Shared\\_Layout.cshtml', ['Shared', '_Layout.cshtml']],
	['Shared\\DisplayTemplates', ['Shared', 'DisplayTemplates']],
	['/Shared/DisplayTemplates/', ['Shared', 'DisplayTemplates']],
	['Shared/', ['Shared']],
	['Components/Default.cshtml', ['Components', 'Default.cshtml']],
];

for (const [path, names] of shownSpellings) {
	test(`R2: tree ancestors of ${JSON.stringify(path)} lists its real folders and itself`, async () => {
		const response = await getAsAdmin(`${API}/tree/ancestors?descendantPath=${encodeURIComponent(path)}`);
		expect(response.status()).toBe(200);
		const items: { name: string; path: string }[] = await response.json();
		expect(items.map((i) => i.name)).toEqual(['', ...names]);
		expect(items.map((i) => i.path).join()).not.toMatch(/\.\.|\/\.\/|views|:|\\\\/i);
	});
}

for (const path of ['/', '\\']) {
	test(`R2: tree children of ${JSON.stringify(path)} lists the folders under Views without Partials`, async () => {
		const response = await getAsAdmin(`${API}/tree/children?parentPath=${encodeURIComponent(path)}`);
		expect(response.status()).toBe(200);
		expect((await response.json()).items.map((i: { name: string }) => i.name)).toEqual(['Components', 'Shared']);
	});
}

for (const path of ['Shared/', 'shared', '/SHARED', 'Shared\\']) {
	test(`R2: tree children of ${JSON.stringify(path)} lists the real names in Shared`, async () => {
		const response = await getAsAdmin(`${API}/tree/children?parentPath=${encodeURIComponent(path)}`);
		expect(response.status()).toBe(200);
		expect((await response.json()).items.map((i: { name: string }) => i.name)).toEqual(['DisplayTemplates', '_Layout.cshtml', 'Error.cshtml']);
	});
}

// The CMS selects by index range, so a negative count gives an empty window and totals that count past the folder.
for (const [path, query, expected] of [
	['Shared/_Layout.cshtml', 'before=-5&after=1', { totalBefore: 6, totalAfter: 0, items: [] }],
	['Shared/Error.cshtml', 'before=1&after=-5', { totalBefore: 1, totalAfter: 5, items: [] }],
	// The CMS's int arithmetic wraps here, so the window is empty and totalAfter is 0.
	['Shared/DisplayTemplates', 'before=-2&after=-2147483648', { totalBefore: 2, totalAfter: 0, items: [] }],
	['Shared/_Layout.cshtml', 'before=-1&after=2147483647', { totalBefore: 2, totalAfter: 0, items: [] }],
] as const) {
	test(`R2: tree siblings of ${path} with ${query} answers an empty window like the CMS`, async () => {
		const response = await getAsAdmin(`${API}/tree/siblings?path=${encodeURIComponent(path)}&${query}`);
		expect(response.status()).toBe(200);
		expect(await response.json()).toEqual(expected);
	});
}

test('R2: a junction in Views is never listed or walked, whether it points at Partials or outside Views', async () => {
	const outside = mkdtempSync(join(tmpdir(), 'shared-views-outside-'));
	const links = [
		['LinkPartials', join(VIEWS_DIR, 'Partials'), 'nav.cshtml'],
		['LinkOutside', outside, 'secret.cshtml'],
	];
	writeFileSync(join(outside, 'secret.cshtml'), '<p>secret</p>');
	try {
		for (const [name, target] of links) symlinkSync(target, join(VIEWS_DIR, name), 'junction');

		const root = await getAsAdmin(`${API}/tree/children?parentPath=/`);
		expect((await root.json()).items.map((i: { name: string }) => i.name)).toEqual(['Components', 'Shared']);

		for (const [name, , file] of links) {
			for (const path of [name, `${name}/${file}`]) {
				const children = await getAsAdmin(`${API}/tree/children?parentPath=${encodeURIComponent(path)}`);
				expect(await children.json()).toMatchObject({ total: 0, items: [] });
				expect((await getAsAdmin(`${API}/tree/ancestors?descendantPath=${encodeURIComponent(path)}`)).status()).toBe(404);
				expect((await getAsAdmin(`${API}/tree/siblings?path=${encodeURIComponent(path)}&before=1&after=1`)).status()).toBe(404);
			}
		}
	} finally {
		// rmdir removes the junction itself, never what it points at (no recursive)
		for (const [name] of links) rmdirSync(join(VIEWS_DIR, name));
		rmSync(outside, { recursive: true, force: true });
	}
});

test('R2: a folder the site cannot read lists as empty and does not break its parent', async () => {
	const folder = join(VIEWS_DIR, 'Shared', 'Locked');
	const user = process.env.USERNAME!;
	mkdirSync(folder);
	try {
		writeFileSync(join(folder, 'Hidden.cshtml'), '<p>hidden</p>');
		execFileSync('icacls', [folder, '/deny', `${user}:(RD)`]);

		const parent = await getAsAdmin(`${API}/tree/children?parentPath=Shared`);
		expect(parent.status()).toBe(200);
		expect((await parent.json()).items.map((i: { name: string }) => i.name)).toEqual(['DisplayTemplates', 'Locked', '_Layout.cshtml', 'Error.cshtml']);

		const children = await getAsAdmin(`${API}/tree/children?parentPath=Shared/Locked`);
		expect(children.status()).toBe(200);
		expect(await children.json()).toMatchObject({ total: 0, items: [] });
	} finally {
		execFileSync('icacls', [folder, '/remove:d', user]);
		rmSync(folder, { recursive: true, force: true });
	}
});
