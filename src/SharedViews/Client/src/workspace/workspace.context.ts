import { SHARED_VIEWS_FILE_ENTITY_TYPE } from '../entity.js';
import { SHARED_VIEWS_DETAIL_REPOSITORY_ALIAS } from '../repository/constants.js';
import type { SharedViewsDetailRepository } from '../repository/detail.repository.js';
import type { SharedViewsFileDetailModel } from '../repository/types.js';
import { SHARED_VIEWS_FILE_WORKSPACE_ALIAS } from './constants.js';
import { SharedViewsWorkspaceEditorElement } from './workspace-editor.element.js';
import type { UmbControllerHost } from '@umbraco-cms/backoffice/controller-api';
import type { IRoutingInfo, PageComponent } from '@umbraco-cms/backoffice/router';
import type { UmbRoutableWorkspaceContext, UmbSubmittableWorkspaceContext } from '@umbraco-cms/backoffice/workspace';
import { UmbLocalizationController } from '@umbraco-cms/backoffice/localization-api';
import { UMB_NOTIFICATION_CONTEXT } from '@umbraco-cms/backoffice/notification';
import { UmbEntityNamedDetailWorkspaceContextBase, UmbWorkspaceIsNewRedirectController } from '@umbraco-cms/backoffice/workspace';
import { UmbServerFileRenameWorkspaceRedirectController } from '@umbraco-cms/backoffice/server-file-system';

export class SharedViewsWorkspaceContext
	extends UmbEntityNamedDetailWorkspaceContextBase<SharedViewsFileDetailModel, SharedViewsDetailRepository>
	implements UmbSubmittableWorkspaceContext, UmbRoutableWorkspaceContext
{
	readonly #localize = new UmbLocalizationController(this);

	public readonly content = this._data.createObservablePartOfCurrent((data) => data?.content);

	constructor(host: UmbControllerHost) {
		super(host, {
			workspaceAlias: SHARED_VIEWS_FILE_WORKSPACE_ALIAS,
			entityType: SHARED_VIEWS_FILE_ENTITY_TYPE,
			detailRepositoryAlias: SHARED_VIEWS_DETAIL_REPOSITORY_ALIAS,
		});

		this.routes.setRoutes([
			{
				path: 'create/parent/:entityType/:parentUnique',
				component: SharedViewsWorkspaceEditorElement,
				setup: async (_component: PageComponent, info: IRoutingInfo) => {
					const parentUnique = info.match.params.parentUnique === 'null' ? null : info.match.params.parentUnique;
					await this.createScaffold({ parent: { entityType: info.match.params.entityType, unique: parentUnique } });
					new UmbWorkspaceIsNewRedirectController(this, this, this.getHostElement().shadowRoot!.querySelector('umb-router-slot')!);
				},
			},
			{
				path: 'edit/:unique',
				component: SharedViewsWorkspaceEditorElement,
				setup: (_component: PageComponent, info: IRoutingInfo) => {
					this.load(info.match.params.unique);
					new UmbServerFileRenameWorkspaceRedirectController(this, this, this.getHostElement().shadowRoot!.querySelector('umb-router-slot')!);
				},
			},
		]);
	}

	// The base class saves without telling the editor, so the toast is raised here. The layout renders the message as is, so it is localized first.
	protected override async _update(currentData: SharedViewsFileDetailModel) {
		await super._update(currentData);
		const notificationContext = await this.getContext(UMB_NOTIFICATION_CONTEXT);
		notificationContext?.peek('positive', { data: { message: this.#localize.term('speechBubbles_operationSavedHeader') } });
	}

	setContent(value: string) {
		this._data.updateCurrent({ content: value });
	}
}

export { SharedViewsWorkspaceContext as api };
