import { expect, test } from '@playwright/test';
import { API, apiGet, editor, login } from './helpers';

test('S6 AC1: a Content-only user gets 403 from the tree root', async ({ page }) => {
	await login(page, editor);
	const response = await apiGet(page, `${API}/tree/root`);
	expect(response.status()).toBe(403);
});

test('S6 AC2: a request with no backoffice login gets 401 from the tree root', async ({ request }) => {
	const response = await request.get(`${API}/tree/root`);
	expect(response.status()).toBe(401);
});
