import { SHARED_VIEWS_DETAIL_STORE_CONTEXT } from '../../repository/detail.store.context-token.js';
import type { SharedViewsFileDetailModel } from '../../repository/types.js';
import { SharedViewsRenameServerDataSource } from './rename.server.data-source.js';
import { UmbRenameServerFileRepositoryBase } from '@umbraco-cms/backoffice/server-file-system';
import type { UmbControllerHost } from '@umbraco-cms/backoffice/controller-api';

export class SharedViewsRenameRepository extends UmbRenameServerFileRepositoryBase<SharedViewsFileDetailModel> {
	constructor(host: UmbControllerHost) {
		super(host, SharedViewsRenameServerDataSource, SHARED_VIEWS_DETAIL_STORE_CONTEXT.toString());
	}
}

export default SharedViewsRenameRepository;
