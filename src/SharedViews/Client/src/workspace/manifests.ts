import { SHARED_VIEWS_MENU_ITEM_ALIAS } from '../tree/constants.js';
import { SHARED_VIEWS_FILE_WORKSPACE_ALIAS, SHARED_VIEWS_FOLDER_WORKSPACE_ALIAS } from './constants.js';
import { SHARED_VIEWS_FILE_ENTITY_TYPE, SHARED_VIEWS_FOLDER_ENTITY_TYPE } from '../entity.js';
import { UMB_IS_SERVER_PRODUCTION_MODE_CONDITION_ALIAS } from '@umbraco-cms/backoffice/server';
import { UMB_WORKSPACE_CONDITION_ALIAS, UmbSubmitWorkspaceAction } from '@umbraco-cms/backoffice/workspace';

const workspaceCondition = { alias: UMB_WORKSPACE_CONDITION_ALIAS, match: SHARED_VIEWS_FILE_WORKSPACE_ALIAS };

export const manifests: Array<UmbExtensionManifest> = [
	{
		type: 'workspace',
		kind: 'routable',
		alias: SHARED_VIEWS_FILE_WORKSPACE_ALIAS,
		name: 'Shared Views File Workspace',
		api: () => import('./workspace.context.js'),
		meta: {
			entityType: SHARED_VIEWS_FILE_ENTITY_TYPE,
		},
	},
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
	{
		type: 'workspaceAction',
		kind: 'default',
		alias: 'SharedViews.WorkspaceAction.Save',
		name: 'Save Shared View',
		api: UmbSubmitWorkspaceAction,
		meta: {
			label: '#buttons_save',
			look: 'primary',
			color: 'positive',
		},
		conditions: [workspaceCondition, { alias: UMB_IS_SERVER_PRODUCTION_MODE_CONDITION_ALIAS, match: false }],
	},
	{
		type: 'workspaceAction',
		alias: 'SharedViews.WorkspaceAction.ProductionMode',
		name: 'Shared Views Production Mode',
		api: () => import('./production-mode.workspace-action.js'),
		element: () => import('./production-mode.workspace-action.element.js'),
		weight: 60,
		conditions: [workspaceCondition, { alias: UMB_IS_SERVER_PRODUCTION_MODE_CONDITION_ALIAS, match: true }],
	},
	{
		type: 'workspaceContext',
		kind: 'menuStructure',
		alias: 'SharedViews.Context.MenuStructure',
		name: 'Shared Views Menu Structure Workspace Context',
		api: () => import('./menu-structure.context.js'),
		meta: {
			menuItemAlias: SHARED_VIEWS_MENU_ITEM_ALIAS,
		},
		conditions: [workspaceCondition],
	},
	{
		type: 'workspaceFooterApp',
		kind: 'menuBreadcrumb',
		alias: 'SharedViews.WorkspaceFooterApp.Breadcrumb',
		name: 'Shared Views Breadcrumb Workspace Footer App',
		conditions: [workspaceCondition],
	},
];
