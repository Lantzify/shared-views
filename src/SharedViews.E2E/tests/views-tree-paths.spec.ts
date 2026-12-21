import { expect, test, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { API, VIEWS_DIR, admin, apiGetAs, createLink, login } from './helpers';

// These only call the API, so the admin logs in once for the file instead of once per test.
let page: Page;

test.beforeAll(async ({ browser }) => {
	page = await (await browser.newContext({ baseURL: process.env.URL, ignoreHTTPSErrors: true })).newPage();
	await login(page, admin);
});

test.afterAll(() => page.context().close());

const getAsAdmin = (path: string) => apiGetAs(page, path, admin);

// Each tree endpoint takes two cases: Partials/blockgrid is refused by the parser, and the junction test below shows the walk is asked (a link exists on disk and only the walk hides it, on every OS).
const refused = 'Partials/blockgrid';

test('R2: tree ancestors and siblings answer 404 for a path the parser refuses', async () => {
	expect((await getAsAdmin(`${API}/tree/ancestors?descendantPath=${encodeURIComponent(refused)}`)).status()).toBe(404);
	expect((await getAsAdmin(`${API}/tree/siblings?path=${encodeURIComponent(refused)}&before=1&after=1`)).status()).toBe(404);
});

test('R2: tree children answers no items for a path the parser refuses', async () => {
	const response = await getAsAdmin(`${API}/tree/children?parentPath=${encodeURIComponent(refused)}`);
	expect(response.status()).toBe(200);
	expect(await response.json()).toMatchObject({ total: 0, items: [] });
});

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
		expect(items.map((i) => i.name)).toEqual(names);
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

test.describe('R2: a junction in Views is never listed or walked, whether it points at Partials or outside Views', () => {
	const removers: (() => void)[] = [];
	test.beforeAll(() => {
		removers.push(createLink('LinkPartials', join(VIEWS_DIR, 'Partials')));
		removers.push(createLink('LinkOutside'));
	});

	test.afterAll(() => removers.forEach((remove) => remove()));

	test('every tree endpoint answers nothing for it', async () => {
		const root = await getAsAdmin(`${API}/tree/children?parentPath=/`);
		expect((await root.json()).items.map((i: { name: string }) => i.name)).toEqual(['Components', 'Shared']);

		for (const [name, file] of [['LinkPartials', 'nav.cshtml'], ['LinkOutside', 'secret.cshtml']]) {
			for (const path of [name, `${name}/${file}`]) {
				const children = await getAsAdmin(`${API}/tree/children?parentPath=${encodeURIComponent(path)}`);
				expect(await children.json()).toMatchObject({ total: 0, items: [] });
				expect((await getAsAdmin(`${API}/tree/ancestors?descendantPath=${encodeURIComponent(path)}`)).status()).toBe(404);
				expect((await getAsAdmin(`${API}/tree/siblings?path=${encodeURIComponent(path)}&before=1&after=1`)).status()).toBe(404);
			}
		}
	});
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
