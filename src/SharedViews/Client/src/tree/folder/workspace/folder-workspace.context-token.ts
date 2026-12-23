import { SHARED_VIEWS_FOLDER_ENTITY_TYPE } from '../../../entity.js';
import type { SharedViewsFolderWorkspaceContext } from './folder-workspace.context.js';
import { UmbContextToken } from '@umbraco-cms/backoffice/context-api';
import type { UmbSubmittableWorkspaceContext } from '@umbraco-cms/backoffice/workspace';

export const SHARED_VIEWS_FOLDER_WORKSPACE_CONTEXT = new UmbContextToken<UmbSubmittableWorkspaceContext, SharedViewsFolderWorkspaceContext>(
	'UmbWorkspaceContext',
	undefined,
	(context): context is SharedViewsFolderWorkspaceContext => context.getEntityType?.() === SHARED_VIEWS_FOLDER_ENTITY_TYPE,
);
