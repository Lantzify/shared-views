import { SHARED_VIEWS_FILE_ENTITY_TYPE, SHARED_VIEWS_FOLDER_ENTITY_TYPE } from '../entity.js';
import { SHARED_VIEWS_DETAIL_REPOSITORY_ALIAS, SHARED_VIEWS_ITEM_REPOSITORY_ALIAS } from '../repository/constants.js';
import { SHARED_VIEWS_RENAME_REPOSITORY_ALIAS } from './rename/constants.js';

export const manifests: Array<UmbExtensionManifest> = [
	{
		type: 'entityAction',
		kind: 'create',
		alias: 'SharedViews.EntityAction.Create',
		name: 'Create Shared View Entity Action',
		weight: 1200,
		// A file never sits at the Views root (SPEC R8), so only folders offer it.
		forEntityTypes: [SHARED_VIEWS_FOLDER_ENTITY_TYPE],
		meta: {
			icon: 'icon-add',
			label: '#actions_create',
			additionalOptions: true,
		},
	},
	{
		type: 'entityCreateOptionAction',
		alias: 'SharedViews.EntityCreateOptionAction.File',
		name: 'Shared Views File Entity Create Option Action',
		weight: 100,
		api: () => import('./create/create-file.option-action.js'),
		forEntityTypes: [SHARED_VIEWS_FOLDER_ENTITY_TYPE],
		meta: {
			icon: 'icon-document-html',
			label: '#sharedViewsLabels_newFile',
		},
	},
	{
		type: 'repository',
		alias: SHARED_VIEWS_RENAME_REPOSITORY_ALIAS,
		name: 'Shared Views Rename Repository',
		api: () => import('./rename/rename.repository.js'),
	},
	{
		type: 'entityAction',
		kind: 'renameServerFile',
		alias: 'SharedViews.EntityAction.Rename',
		name: 'Rename Shared View Entity Action',
		forEntityTypes: [SHARED_VIEWS_FILE_ENTITY_TYPE],
		meta: {
			renameRepositoryAlias: SHARED_VIEWS_RENAME_REPOSITORY_ALIAS,
			itemRepositoryAlias: SHARED_VIEWS_ITEM_REPOSITORY_ALIAS,
		},
	},
	{
		type: 'entityAction',
		kind: 'delete',
		alias: 'SharedViews.EntityAction.Delete',
		name: 'Delete Shared View Entity Action',
		forEntityTypes: [SHARED_VIEWS_FILE_ENTITY_TYPE],
		meta: {
			detailRepositoryAlias: SHARED_VIEWS_DETAIL_REPOSITORY_ALIAS,
			itemRepositoryAlias: SHARED_VIEWS_ITEM_REPOSITORY_ALIAS,
		},
	},
];
