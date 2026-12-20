import type { SharedViewsFileDetailModel } from './types.js';
import { SHARED_VIEWS_DETAIL_STORE_CONTEXT } from './detail.store.context-token.js';
import type { UmbControllerHost } from '@umbraco-cms/backoffice/controller-api';
import { UmbDetailStoreBase } from '@umbraco-cms/backoffice/store';

export class SharedViewsDetailStore extends UmbDetailStoreBase<SharedViewsFileDetailModel> {
	constructor(host: UmbControllerHost) {
		super(host, SHARED_VIEWS_DETAIL_STORE_CONTEXT.toString());
	}
}

export default SharedViewsDetailStore;
