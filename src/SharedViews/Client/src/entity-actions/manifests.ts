import type { ManifestEntityCreateOptionAction, MetaEntityCreateOptionAction } from '@umbraco-cms/backoffice/entity-create-option-action';
import { SHARED_VIEWS_FILE_ENTITY_TYPE, SHARED_VIEWS_FOLDER_ENTITY_TYPE, SHARED_VIEWS_ROOT_ENTITY_TYPE } from '../entity.js';
import {
	SHARED_VIEWS_DETAIL_REPOSITORY_ALIAS,
	SHARED_VIEWS_FOLDER_REPOSITORY_ALIAS,
	SHARED_VIEWS_ITEM_REPOSITORY_ALIAS,
} from '../repository/constants.js';
import { SHARED_VIEWS_RENAME_REPOSITORY_ALIAS } from './rename/constants.js';
import { UMB_IS_SERVER_PRODUCTION_MODE_CONDITION_ALIAS } from '@umbraco-cms/backoffice/server';

// Views are read-only in Production mode, as Partial Views are.
const notInProductionMode = [{ alias: UMB_IS_SERVER_PRODUCTION_MODE_CONDITION_ALIAS, match: false }];

// The CMS's folder kind types aren't exported, so the meta it adds is typed here.
const folderCreateOption: ManifestEntityCreateOptionAction<MetaEntityCreateOptionAction & { folderRepositoryAlias: string }> = {
	type: 'entityCreateOptionAction',
	kind: 'folder',
	alias: 'SharedViews.EntityCreateOptionAction.Folder',
	name: 'Shared Views Folder Entity Create Option Action',
	forEntityTypes: [SHARED_VIEWS_ROOT_ENTITY_TYPE, SHARED_VIEWS_FOLDER_ENTITY_TYPE],
	meta: {
		icon: 'icon-folder',
		label: '#create_folder',
		additionalOptions: true,
		folderRepositoryAlias: SHARED_VIEWS_FOLDER_REPOSITORY_ALIAS,
	},
};

export const manifests: Array<UmbExtensionManifest> = [
	{
		type: 'entityAction',
		kind: 'create',
		alias: 'SharedViews.EntityAction.Create',
		name: 'Create Shared View Entity Action',
		weight: 1200,
		forEntityTypes: [SHARED_VIEWS_ROOT_ENTITY_TYPE, SHARED_VIEWS_FOLDER_ENTITY_TYPE],
		meta: {
			icon: 'icon-add',
			label: '#actions_create',
			additionalOptions: true,
		},
		conditions: notInProductionMode,
	},
	{
		type: 'entityCreateOptionAction',
		alias: 'SharedViews.EntityCreateOptionAction.File',
		name: 'Shared Views File Entity Create Option Action',
		weight: 100,
		api: () => import('./create/create-file.option-action.js'),
		// A file never sits at the Views root (SPEC R8), so only folders offer it.
		forEntityTypes: [SHARED_VIEWS_FOLDER_ENTITY_TYPE],
		meta: {
			icon: 'icon-document-html',
			label: '#sharedViewsLabels_newFile',
		},
	},
	folderCreateOption,
	{
		type: 'entityAction',
		kind: 'folderDelete',
		alias: 'SharedViews.EntityAction.Folder.Delete',
		name: 'Delete Shared Views folder Entity Action',
		forEntityTypes: [SHARED_VIEWS_FOLDER_ENTITY_TYPE],
		meta: {
			folderRepositoryAlias: SHARED_VIEWS_FOLDER_REPOSITORY_ALIAS,
		},
		conditions: notInProductionMode,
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
		conditions: notInProductionMode,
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
		conditions: notInProductionMode,
	},
];
