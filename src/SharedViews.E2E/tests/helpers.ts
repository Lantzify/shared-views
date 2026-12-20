import type { Locator, Page } from '@playwright/test';
import { UiHelpers } from '@umbraco-cms/acceptance-test-helpers';
import { existsSync, mkdirSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';

export const VIEWS_DIR = join(import.meta.dirname, '../../SharedViews.Web/Views');

export const admin = { email: 'admin@example.com', password: 'Admin1234!' };
export const editor = { email: 'editor@example.com', password: 'Editor1234!' };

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
