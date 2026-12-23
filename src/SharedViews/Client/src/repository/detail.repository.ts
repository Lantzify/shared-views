import type { SharedViewsFileDetailModel } from './types.js';
import { SharedViewsDetailServerDataSource } from './detail.server.data-source.js';
import { SHARED_VIEWS_DETAIL_STORE_CONTEXT } from './detail.store.context-token.js';
import { UmbDetailRepositoryBase } from '@umbraco-cms/backoffice/repository';
import type { UmbControllerHost } from '@umbraco-cms/backoffice/controller-api';

export class SharedViewsDetailRepository extends UmbDetailRepositoryBase<SharedViewsFileDetailModel> {
	constructor(host: UmbControllerHost) {
		super(host, SharedViewsDetailServerDataSource, SHARED_VIEWS_DETAIL_STORE_CONTEXT);
	}
}

export default SharedViewsDetailRepository;
