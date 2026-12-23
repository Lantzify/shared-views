import { SharedViewsFolderServerDataSource } from './folder.server.data-source.js';
import { SHARED_VIEWS_FOLDER_STORE_CONTEXT } from './folder.store.context-token.js';
import { UmbDetailRepositoryBase } from '@umbraco-cms/backoffice/repository';
import type { UmbControllerHost } from '@umbraco-cms/backoffice/controller-api';
import type { UmbFolderModel } from '@umbraco-cms/backoffice/tree';

export class SharedViewsFolderRepository extends UmbDetailRepositoryBase<UmbFolderModel> {
	constructor(host: UmbControllerHost) {
		super(host, SharedViewsFolderServerDataSource, SHARED_VIEWS_FOLDER_STORE_CONTEXT);
	}
}

export default SharedViewsFolderRepository;
