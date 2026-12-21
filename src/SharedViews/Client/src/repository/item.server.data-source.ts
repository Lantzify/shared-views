import { SharedViewsService } from '../api/index.js';
import type { ViewItemResponseModel } from '../api/index.js';
import { SHARED_VIEWS_FILE_ENTITY_TYPE, SHARED_VIEWS_FOLDER_ENTITY_TYPE } from '../entity.js';
import type { SharedViewsItemModel } from './types.js';
import { umbHttpClient } from '@umbraco-cms/backoffice/http-client';
import { UmbServerFilePathUniqueSerializer } from '@umbraco-cms/backoffice/server-file-system';
import type { UmbControllerHost } from '@umbraco-cms/backoffice/controller-api';
import { UmbItemServerDataSourceBase } from '@umbraco-cms/backoffice/repository';

const serializer = new UmbServerFilePathUniqueSerializer();

export class SharedViewsItemServerDataSource extends UmbItemServerDataSourceBase<ViewItemResponseModel, SharedViewsItemModel> {
	constructor(host: UmbControllerHost) {
		super(host, {
			getItems: (uniques) =>
				SharedViewsService.getSharedViewsItem({
					client: umbHttpClient,
					query: { path: uniques.flatMap((unique) => serializer.toServerPath(unique) ?? []) },
				}),
			mapper: (item) => ({
				entityType: item.isFolder ? SHARED_VIEWS_FOLDER_ENTITY_TYPE : SHARED_VIEWS_FILE_ENTITY_TYPE,
				unique: serializer.toUnique(item.path),
				parentUnique: item.parent ? serializer.toUnique(item.parent.path) : null,
				name: item.name,
				isFolder: item.isFolder,
			}),
		});
	}
}
