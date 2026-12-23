import { SHARED_VIEWS_ROOT_ENTITY_TYPE } from '../entity.js';
import { SharedViewsTreeServerDataSource } from './tree.server.data-source.js';
import type { SharedViewsTreeItemModel, SharedViewsTreeRootModel } from './types.js';
import type { UmbApi } from '@umbraco-cms/backoffice/extension-api';
import type { UmbControllerHost } from '@umbraco-cms/backoffice/controller-api';
import { UmbTreeRepositoryBase } from '@umbraco-cms/backoffice/tree';

export class SharedViewsTreeRepository
	extends UmbTreeRepositoryBase<SharedViewsTreeItemModel, SharedViewsTreeRootModel>
	implements UmbApi
{
	constructor(host: UmbControllerHost) {
		super(host, SharedViewsTreeServerDataSource);
	}

	async requestTreeRoot() {
		// take 0 asks only for the total, which decides whether Views gets an expand arrow
		const { data: treeRootData } = await this._treeSource.getRootItems({ skip: 0, take: 0 });
		const hasChildren = treeRootData ? treeRootData.total > 0 : false;

		const data: SharedViewsTreeRootModel = {
			unique: null,
			entityType: SHARED_VIEWS_ROOT_ENTITY_TYPE,
			name: '#sharedViewsLabels_views',
			hasChildren,
			isFolder: true,
		};

		return { data };
	}
}

export default SharedViewsTreeRepository;
