import type { SharedViewsItemModel } from './types.js';
import { SharedViewsItemServerDataSource } from './item.server.data-source.js';
import { SHARED_VIEWS_ITEM_STORE_CONTEXT } from './item.store.context-token.js';
import { UmbItemRepositoryBase } from '@umbraco-cms/backoffice/repository';
import type { UmbControllerHost } from '@umbraco-cms/backoffice/controller-api';

export class SharedViewsItemRepository extends UmbItemRepositoryBase<SharedViewsItemModel> {
	constructor(host: UmbControllerHost) {
		super(host, SharedViewsItemServerDataSource, SHARED_VIEWS_ITEM_STORE_CONTEXT);
	}
}

export default SharedViewsItemRepository;
