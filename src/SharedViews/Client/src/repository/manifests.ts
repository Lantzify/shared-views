import {
	SHARED_VIEWS_DETAIL_REPOSITORY_ALIAS,
	SHARED_VIEWS_DETAIL_STORE_ALIAS,
	SHARED_VIEWS_FOLDER_REPOSITORY_ALIAS,
	SHARED_VIEWS_FOLDER_STORE_ALIAS,
	SHARED_VIEWS_ITEM_REPOSITORY_ALIAS,
	SHARED_VIEWS_ITEM_STORE_ALIAS,
} from './constants.js';
import { SharedViewsDetailStore } from './detail.store.js';
import { SharedViewsFolderStore } from './folder.store.js';
import { SharedViewsItemStore } from './item.store.js';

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
	{
		type: 'repository',
		alias: SHARED_VIEWS_ITEM_REPOSITORY_ALIAS,
		name: 'Shared Views Item Repository',
		api: () => import('./item.repository.js'),
	},
	{
		type: 'itemStore',
		alias: SHARED_VIEWS_ITEM_STORE_ALIAS,
		name: 'Shared Views Item Store',
		api: SharedViewsItemStore,
	},
	{
		type: 'repository',
		alias: SHARED_VIEWS_FOLDER_REPOSITORY_ALIAS,
		name: 'Shared Views Folder Repository',
		api: () => import('./folder.repository.js'),
	},
	{
		type: 'store',
		alias: SHARED_VIEWS_FOLDER_STORE_ALIAS,
		name: 'Shared Views Folder Store',
		api: SharedViewsFolderStore,
	},
];
