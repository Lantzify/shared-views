import { SHARED_VIEWS_FOLDER_ENTITY_TYPE } from '../../../entity.js';
import { SHARED_VIEWS_FOLDER_REPOSITORY_ALIAS } from '../../../repository/constants.js';
import type { SharedViewsFolderRepository } from '../../../repository/folder.repository.js';
import { SHARED_VIEWS_FOLDER_WORKSPACE_ALIAS } from './constants.js';
import { SharedViewsFolderWorkspaceEditorElement } from './folder-workspace-editor.element.js';
import type { UmbControllerHost } from '@umbraco-cms/backoffice/controller-api';
import type { IRoutingInfo, PageComponent } from '@umbraco-cms/backoffice/router';
import type { UmbFolderModel } from '@umbraco-cms/backoffice/tree';
import type { UmbRoutableWorkspaceContext, UmbSubmittableWorkspaceContext } from '@umbraco-cms/backoffice/workspace';
import { UmbEntityNamedDetailWorkspaceContextBase } from '@umbraco-cms/backoffice/workspace';

export class SharedViewsFolderWorkspaceContext
	extends UmbEntityNamedDetailWorkspaceContextBase<UmbFolderModel, SharedViewsFolderRepository>
	implements UmbSubmittableWorkspaceContext, UmbRoutableWorkspaceContext
{
	constructor(host: UmbControllerHost) {
		super(host, {
			workspaceAlias: SHARED_VIEWS_FOLDER_WORKSPACE_ALIAS,
			entityType: SHARED_VIEWS_FOLDER_ENTITY_TYPE,
			detailRepositoryAlias: SHARED_VIEWS_FOLDER_REPOSITORY_ALIAS,
		});

		this.routes.setRoutes([
			{
				path: 'edit/:unique',
				component: SharedViewsFolderWorkspaceEditorElement,
				setup: (_component: PageComponent, info: IRoutingInfo) => {
					this.load(info.match.params.unique);
				},
			},
		]);
	}
}

export { SharedViewsFolderWorkspaceContext as api };
