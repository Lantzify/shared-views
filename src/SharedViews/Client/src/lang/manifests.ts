export const manifests: Array<UmbExtensionManifest> = [
	{
		type: 'localization',
		alias: 'SharedViews.Localization.En',
		name: 'Shared Views English',
		meta: { culture: 'en' },
		js: () => import('./en.js'),
	},
	{
		type: 'localization',
		alias: 'SharedViews.Localization.Ja',
		name: 'Shared Views Japanese',
		meta: { culture: 'ja' },
		js: () => import('./ja.js'),
	},
];
