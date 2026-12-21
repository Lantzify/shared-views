import type { SharedViewsItemModel } from './types.js';
import { SHARED_VIEWS_ITEM_STORE_CONTEXT } from './item.store.context-token.js';
import type { UmbControllerHost } from '@umbraco-cms/backoffice/controller-api';
import { UmbItemStoreBase } from '@umbraco-cms/backoffice/store';

export class SharedViewsItemStore extends UmbItemStoreBase<SharedViewsItemModel> {
	constructor(host: UmbControllerHost) {
		super(host, SHARED_VIEWS_ITEM_STORE_CONTEXT.toString());
	}
}

export default SharedViewsItemStore;
