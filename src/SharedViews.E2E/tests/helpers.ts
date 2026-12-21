import { expect, type Locator, type Page } from '@playwright/test';
import { UiHelpers } from '@umbraco-cms/acceptance-test-helpers';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, rmdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { DatabaseSync } from 'node:sqlite';
import { join } from 'node:path';

export const VIEWS_DIR = join(import.meta.dirname, '../../SharedViews.Web/Views');

export const admin = { email: 'admin@example.com', password: 'Admin1234!' };
export const editor = { email: 'editor@example.com', password: 'Editor1234!' };
export const settingsUser = { email: 'settings@example.com', password: 'Settings1234!' };

export const API = '/umbraco/management/api/v1/shared-views';

// A refresh token is single-use, so a shared storage state goes stale after the first test: log in in each test, or once per file for API-only tests.
export async function login(page: Page, user: { email: string; password: string }) {
	const ui = new UiHelpers(page);
	await ui.goToBackOffice();
	await ui.login.enterEmail(user.email);
	await ui.login.enterPassword(user.password);
	await ui.login.clickLoginButton();
	await page.locator('umb-backoffice-header').waitFor();
}

// The "[redacted]" bearer tells the server to take the real token from the httpOnly cookie, as the backoffice does.
export const apiGet = (page: Page, path: string) =>
	page.request.get(path, { headers: { Authorization: 'Bearer [redacted]' } });

export const apiPut = (page: Page, path: string, content: string) =>
	page.request.put(path, { headers: { Authorization: 'Bearer [redacted]' }, data: { content } });

export const apiPost = (page: Page, name: string, parent: string | null, content = '') =>
	page.request.post(API, { headers: { Authorization: 'Bearer [redacted]' }, data: { name, parent: parent === null ? null : { path: parent }, content } });

export const apiRename = (page: Page, path: string, name: string) =>
	page.request.put(`${API}/${encodeURIComponent(path)}/rename`, { headers: { Authorization: 'Bearer [redacted]' }, data: { name } });

export const apiDelete = (page: Page, path: string) =>
	page.request.delete(`${API}/${encodeURIComponent(path)}`, { headers: { Authorization: 'Bearer [redacted]' } });

export const apiGetFolder = (page: Page, path: string) =>
	page.request.get(`${API}/folder/${encodeURIComponent(path)}`, { headers: { Authorization: 'Bearer [redacted]' } });

export const apiPostFolder = (page: Page, name: string, parent: string | null) =>
	page.request.post(`${API}/folder`, { headers: { Authorization: 'Bearer [redacted]' }, data: { name, parent: parent === null ? null : { path: parent } } });

export const apiDeleteFolder = (page: Page, path: string) =>
	page.request.delete(`${API}/folder/${encodeURIComponent(path)}`, { headers: { Authorization: 'Bearer [redacted]' } });

// A session shared across tests can lapse: log in again on a 401 and retry the call once.
export async function apiGetAs(page: Page, path: string, user: { email: string; password: string }) {
	const response = await apiGet(page, path);
	if (response.status() !== 401) {
		return response;
	}

	await login(page, user);
	return apiGet(page, path);
}

export async function openSettings(page: Page) {
	await page.goto('/umbraco/section/settings');
	await templatingMenu(page).locator('uui-menu-item[label="Partial Views"]').waitFor();
}

export const templatingMenu = (page: Page) => page.getByTestId('section-sidebar:Umb.SectionSidebarMenu.Templating');

export const treeItem = (page: Page, label: string) =>
	templatingMenu(page).locator(`uui-menu-item[label="${label}"]`);

export const menuLabels = (page: Page) =>
	templatingMenu(page).locator('uui-menu-item').evaluateAll((items) => items.map((i) => i.getAttribute('label')));

export const childLabels = (item: Locator) =>
	item.evaluate((el) =>
		Array.from(el.children)
			.filter((c) => c.tagName === 'UMB-TREE-ITEM')
			.flatMap((c) => c.querySelector('umb-default-tree-item')?.shadowRoot?.querySelector('uui-menu-item')?.getAttribute('label') ?? []),
	);

export async function expand(item: Locator) {
	await item.locator('#caret-button').first().click();
}

// Runs body with the folders moved out of Views, so a test can see Views as a site with only Partials and root files.
export async function withoutFolders(names: string[], body: () => Promise<void>) {
	const hidden = join(VIEWS_DIR, '../.e2e-hidden');
	mkdirSync(hidden, { recursive: true });
	try {
		names.forEach((n) => renameSync(join(VIEWS_DIR, n), join(hidden, n)));
		await body();
	} finally {
		names.filter((n) => existsSync(join(hidden, n))).forEach((n) => renameSync(join(hidden, n), join(VIEWS_DIR, n)));
		rmSync(hidden, { recursive: true, force: true });
	}
}

const siteViews = VIEWS_DIR.replaceAll('\\', '/');

// Paths no endpoint may reach: the tree answers 404 or an empty list, a file read 404, a file write 400 for a refused path and 404 for any other.
export const hiddenPaths = [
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

// A link in Views to a folder outside it that holds secret.cshtml. A plain existence check finds both, but the walk never lists them, on every OS.
export const LINK = 'LinkHidden';
export const LINK_FILE = `${LINK}/secret.cshtml`;

// Links name in Views to target, or to a new folder outside Views that holds secret.cshtml. Returns the function that removes the link and that folder.
// A link a stopped run left behind is cleared first. rmdir takes the link itself, never what it points at.
export function createLink(name = LINK, target?: string) {
	const link = join(VIEWS_DIR, name);
	if (lstatSync(link, { throwIfNoEntry: false })?.isSymbolicLink()) rmdirSync(link);

	const outside = target === undefined ? mkdtempSync(join(tmpdir(), 'shared-views-outside-')) : undefined;
	try {
		if (outside) writeFileSync(join(outside, 'secret.cshtml'), '<p>secret</p>');
		symlinkSync(target ?? outside!, link, 'junction');
	} catch (error) {
		if (outside) rmSync(outside, { recursive: true, force: true });
		throw error;
	}

	return () => {
		rmdirSync(link);
		if (outside) rmSync(outside, { recursive: true, force: true });
	};
}

export const LAYOUT = join(VIEWS_DIR, 'Shared', '_Layout.cshtml');

// Every file under Views with its bytes (a link is neither a file nor a folder here), to restore after a test that saves and to prove a refused write changed nothing.
export function snapshotViews(dir = VIEWS_DIR): Map<string, Buffer> {
	const files = new Map<string, Buffer>();
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		const path = join(dir, entry.name);
		if (entry.isDirectory()) snapshotViews(path).forEach((bytes, file) => files.set(file, bytes));
		else if (entry.isFile()) files.set(path, readFileSync(path));
	}
	return files;
}

// Every folder under Views, which a snapshot of the files can't show: a refused create must not leave an empty one.
export const viewsFolders = () =>
	readdirSync(VIEWS_DIR, { recursive: true, withFileTypes: true })
		.filter((e) => e.isDirectory())
		.map((e) => join(e.parentPath, e.name));

export function restoreViews(snapshot: Map<string, Buffer>) {
	snapshot.forEach((bytes, file) => writeFileSync(file, bytes));
}

// Mirrors R2's refusals (ViewPath.Parse), so a write to a refused path expects 400 and to any other hidden path 404.
export function isRefusedPath(path: string) {
	const parts = path.split(/[/\\]/);
	const start = parts[0] === '' ? 1 : 0;
	const end = parts.length > start && parts[parts.length - 1] === '' ? parts.length - 1 : parts.length;
	const names = parts.slice(start, end);
	return names.some((n) => n === '' || n === '.' || n === '..' || /[:<>"|?*\0-\x1f]/.test(n)) || names[0]?.toLowerCase() === 'partials';
}

// The Management API has no audit log endpoint for files, so these read umbracoLog from the demo site's database.
// Only the entries a view operation adds on top of the base's own, which carry the path as their comment.
function withLog<T>(read: (db: DatabaseSync) => T) {
	const db = new DatabaseSync(join(VIEWS_DIR, '../umbraco/Data/Umbraco.sqlite.db'), { readOnly: true });
	try {
		return read(db);
	} finally {
		db.close();
	}
}

export const lastAuditId = () =>
	withLog((db) => (db.prepare('select coalesce(max(id), 0) as id from umbracoLog').get() as { id: number }).id);

export const viewAuditEntriesAfter = (lastId: number) =>
	withLog(
		(db) =>
			db
				.prepare(
					"select l.logHeader, l.logComment, u.userEmail from umbracoLog l left join umbracoUser u on u.id = l.userId where l.entityType = 'ViewFile' and l.logComment is not null and l.id > ? order by l.id",
				)
				.all(lastId) as { logHeader: string; logComment: string; userEmail: string }[],
	);

export const SHARED = join(VIEWS_DIR, 'Shared');

// Clicks an action of a tree item. The tree promotes the first actions to buttons next to the item and puts the rest in its "..." menu,
// where a label ends in an ellipsis when the action opens something.
export async function clickTreeAction(page: Page, label: string, action: string) {
	const item = treeItem(page, label).first();
	await item.locator('#menu-item').first().hover({ force: true });
	const button = item.locator(`uui-button[label^="${action}"]`).first();
	const menu = item.locator('#action-modal').first();
	// The actions render once the item is in the viewport, so wait for either before choosing between them.
	await expect(button.or(menu).first()).toBeAttached();
	if (await button.count()) return button.click();

	await menu.click({ force: true });
	await page.locator(`umb-entity-action-list uui-menu-item[label^="${action}"]`).click();
}

export const expectEditorToContain = (page: Page, text: string) =>
	expect(page.locator('umb-code-editor .view-lines')).toContainText(text);
