import { SHARED_VIEWS_TREE_REPOSITORY_ALIAS } from '../tree/constants.js';
import type { UmbControllerHost } from '@umbraco-cms/backoffice/controller-api';
import { UmbMenuTreeStructureWorkspaceContextBase } from '@umbraco-cms/backoffice/menu';

export class SharedViewsMenuStructureWorkspaceContext extends UmbMenuTreeStructureWorkspaceContextBase {
	constructor(host: UmbControllerHost) {
		super(host, { treeRepositoryAlias: SHARED_VIEWS_TREE_REPOSITORY_ALIAS });
	}
}

export default SharedViewsMenuStructureWorkspaceContext;
