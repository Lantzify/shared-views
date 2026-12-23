import { SHARED_VIEWS_FOLDER_ENTITY_TYPE } from '../../../entity.js';
import { SHARED_VIEWS_FOLDER_WORKSPACE_ALIAS } from './constants.js';

export const manifests: Array<UmbExtensionManifest> = [
	{
		type: 'workspace',
		kind: 'routable',
		alias: SHARED_VIEWS_FOLDER_WORKSPACE_ALIAS,
		name: 'Shared Views Folder Workspace',
		api: () => import('./folder-workspace.context.js'),
		meta: {
			entityType: SHARED_VIEWS_FOLDER_ENTITY_TYPE,
		},
	},
];
