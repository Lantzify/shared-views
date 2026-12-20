import { SharedViewsService } from '../api/index.js';
import type { FileSystemTreeItemPresentationModel } from '../api/index.js';
import {
	SHARED_VIEWS_FILE_ENTITY_TYPE,
	SHARED_VIEWS_FOLDER_ENTITY_TYPE,
	SHARED_VIEWS_ROOT_ENTITY_TYPE,
} from '../entity.js';
import type { SharedViewsTreeItemModel } from './types.js';
import { umbHttpClient } from '@umbraco-cms/backoffice/http-client';
import { UmbServerFilePathUniqueSerializer } from '@umbraco-cms/backoffice/server-file-system';
import type {
	UmbTreeAncestorsOfRequestArgs,
	UmbTreeChildrenOfRequestArgs,
	UmbTreeRootItemsRequestArgs,
} from '@umbraco-cms/backoffice/tree';
import { UmbTreeServerDataSourceBase } from '@umbraco-cms/backoffice/tree';
import type { UmbControllerHost } from '@umbraco-cms/backoffice/controller-api';

export class SharedViewsTreeServerDataSource extends UmbTreeServerDataSourceBase<
	FileSystemTreeItemPresentationModel,
	SharedViewsTreeItemModel
> {
	constructor(host: UmbControllerHost) {
		super(host, {
			getRootItems,
			getChildrenOf,
			getAncestorsOf,
			mapper,
		});
	}
}

const getRootItems = (args: UmbTreeRootItemsRequestArgs) =>
	SharedViewsService.getSharedViewsTreeRoot({ client: umbHttpClient, query: { skip: args.skip, take: args.take } });

const getChildrenOf = (args: UmbTreeChildrenOfRequestArgs) => {
	const parentPath = new UmbServerFilePathUniqueSerializer().toServerPath(args.parent.unique);

	if (parentPath === null) {
		return getRootItems(args);
	}

	return SharedViewsService.getSharedViewsTreeChildren({
		client: umbHttpClient,
		query: { parentPath, skip: args.skip, take: args.take },
	});
};

const getAncestorsOf = (args: UmbTreeAncestorsOfRequestArgs) => {
	const descendantPath = new UmbServerFilePathUniqueSerializer().toServerPath(args.treeItem.unique);
	if (!descendantPath) throw new Error('Descendant path is not available');

	return SharedViewsService.getSharedViewsTreeAncestors({ client: umbHttpClient, query: { descendantPath } });
};

const mapper = (item: FileSystemTreeItemPresentationModel): SharedViewsTreeItemModel => {
	const serializer = new UmbServerFilePathUniqueSerializer();

	return {
		unique: serializer.toUnique(item.path),
		parent: {
			unique: item.parent ? serializer.toUnique(item.parent.path) : null,
			entityType: item.parent ? SHARED_VIEWS_FOLDER_ENTITY_TYPE : SHARED_VIEWS_ROOT_ENTITY_TYPE,
		},
		entityType: item.isFolder ? SHARED_VIEWS_FOLDER_ENTITY_TYPE : SHARED_VIEWS_FILE_ENTITY_TYPE,
		name: item.name,
		isFolder: item.isFolder,
		hasChildren: item.hasChildren,
		icon: item.isFolder ? undefined : 'icon-document-html',
	};
};
