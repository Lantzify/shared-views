import { SHARED_VIEWS_FOLDER_STORE_CONTEXT } from './folder.store.context-token.js';
import type { UmbControllerHost } from '@umbraco-cms/backoffice/controller-api';
import { UmbDetailStoreBase } from '@umbraco-cms/backoffice/store';
import type { UmbFolderModel } from '@umbraco-cms/backoffice/tree';

export class SharedViewsFolderStore extends UmbDetailStoreBase<UmbFolderModel> {
	constructor(host: UmbControllerHost) {
		super(host, SHARED_VIEWS_FOLDER_STORE_CONTEXT.toString());
	}
}

export default SharedViewsFolderStore;
