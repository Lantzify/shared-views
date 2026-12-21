import { defineConfig } from '@playwright/test';
import base from './playwright.config';

// The demo site in Production mode, for views-production.spec.ts alone. It shares the demo database, so it runs after the main suite, never with it.
export default defineConfig({
	...base,
	testIgnore: undefined,
	testMatch: 'views-production.spec.ts',
	webServer: {
		...base.webServer,
		// Production mode needs a Release build, models off, HTTPS enforced and an application URL.
		command: 'node clean-db.ts && dotnet run -c Release --project ../SharedViews.Web --no-launch-profile --urls https://localhost:44362',
		env: {
			ASPNETCORE_ENVIRONMENT: 'Development',
			Umbraco__CMS__Runtime__Mode: 'Production',
			Umbraco__CMS__ModelsBuilder__ModelsMode: 'Nothing',
			Umbraco__CMS__Global__UseHttps: 'true',
			Umbraco__CMS__WebRouting__UmbracoApplicationUrl: 'https://localhost:44362',
		},
		// A site already running is the Development one, which would fail every check.
		reuseExistingServer: false,
	},
});
