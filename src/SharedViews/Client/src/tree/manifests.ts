import {
	SHARED_VIEWS_FILE_ENTITY_TYPE,
	SHARED_VIEWS_FOLDER_ENTITY_TYPE,
	SHARED_VIEWS_ROOT_ENTITY_TYPE,
} from '../entity.js';
import {
	SHARED_VIEWS_MENU_ITEM_ALIAS,
	SHARED_VIEWS_TREE_ALIAS,
	SHARED_VIEWS_TREE_REPOSITORY_ALIAS,
} from './constants.js';
import { manifests as folderWorkspaceManifests } from './folder/workspace/manifests.js';

export const manifests: Array<UmbExtensionManifest> = [
	...folderWorkspaceManifests,
	{
		type: 'repository',
		alias: SHARED_VIEWS_TREE_REPOSITORY_ALIAS,
		name: 'Shared Views Tree Repository',
		api: () => import('./tree.repository.js'),
	},
	{
		type: 'tree',
		kind: 'default',
		alias: SHARED_VIEWS_TREE_ALIAS,
		name: 'Shared Views Tree',
		meta: {
			repositoryAlias: SHARED_VIEWS_TREE_REPOSITORY_ALIAS,
		},
	},
	{
		type: 'treeItem',
		kind: 'default',
		alias: 'SharedViews.TreeItem',
		name: 'Shared Views Tree Item',
		forEntityTypes: [SHARED_VIEWS_ROOT_ENTITY_TYPE, SHARED_VIEWS_FOLDER_ENTITY_TYPE, SHARED_VIEWS_FILE_ENTITY_TYPE],
	},
	{
		type: 'workspace',
		kind: 'default',
		alias: 'SharedViews.Workspace.Root',
		name: 'Shared Views Root Workspace',
		meta: {
			entityType: SHARED_VIEWS_ROOT_ENTITY_TYPE,
			headline: '#sharedViewsLabels_views',
		},
	},
	{
		type: 'menuItem',
		kind: 'tree',
		alias: SHARED_VIEWS_MENU_ITEM_ALIAS,
		name: 'Shared Views Menu Item',
		// Partial Views is 40 and Stylesheets 20, so 30 lands right after Partial Views.
		weight: 30,
		meta: {
			label: '#sharedViewsLabels_views',
			treeAlias: SHARED_VIEWS_TREE_ALIAS,
			menus: ['Umb.Menu.Templating'],
		},
	},
];
