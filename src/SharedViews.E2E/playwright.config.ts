import { defineConfig, devices } from '@playwright/test';

// The helpers read these at import time, so set the demo site's values before anything imports them.
process.env.URL ??= 'https://localhost:44362';

export default defineConfig({
	testDir: './tests',
	testIgnore: 'views-production.spec.ts',
	workers: 1,
	webServer: {
		command: 'node clean-db.ts && dotnet run --project ../SharedViews.Web --no-launch-profile --urls https://localhost:44362',
		env: { ASPNETCORE_ENVIRONMENT: 'Development' },
		url: process.env.URL,
		ignoreHTTPSErrors: true,
		reuseExistingServer: true,
		timeout: 240_000,
	},
	use: { baseURL: process.env.URL, ignoreHTTPSErrors: true, testIdAttribute: 'data-mark', ...devices['Desktop Chrome'] },
});
