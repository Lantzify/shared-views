import { SHARED_VIEWS_FILE_ENTITY_TYPE } from '../entity.js';
import type { SharedViewsWorkspaceContext } from './workspace.context.js';
import { UmbContextToken } from '@umbraco-cms/backoffice/context-api';
import type { UmbSubmittableWorkspaceContext } from '@umbraco-cms/backoffice/workspace';

export const SHARED_VIEWS_WORKSPACE_CONTEXT = new UmbContextToken<UmbSubmittableWorkspaceContext, SharedViewsWorkspaceContext>(
	'UmbWorkspaceContext',
	undefined,
	(context): context is SharedViewsWorkspaceContext => context.getEntityType?.() === SHARED_VIEWS_FILE_ENTITY_TYPE,
);
