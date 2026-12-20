import { SHARED_VIEWS_DETAIL_REPOSITORY_ALIAS, SHARED_VIEWS_DETAIL_STORE_ALIAS } from './constants.js';
import { SharedViewsDetailStore } from './detail.store.js';

export const manifests: Array<UmbExtensionManifest> = [
	{
		type: 'repository',
		alias: SHARED_VIEWS_DETAIL_REPOSITORY_ALIAS,
		name: 'Shared Views Detail Repository',
		api: () => import('./detail.repository.js'),
	},
	{
		type: 'store',
		alias: SHARED_VIEWS_DETAIL_STORE_ALIAS,
		name: 'Shared Views Detail Store',
		api: SharedViewsDetailStore,
	},
];
