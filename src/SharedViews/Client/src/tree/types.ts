import type { SharedViewsFileEntityType, SharedViewsFolderEntityType, SharedViewsRootEntityType } from '../entity.js';
import type { UmbTreeItemModel, UmbTreeRootModel } from '@umbraco-cms/backoffice/tree';

export interface SharedViewsTreeItemModel extends UmbTreeItemModel {
	entityType: SharedViewsFileEntityType | SharedViewsFolderEntityType;
}

export interface SharedViewsTreeRootModel extends UmbTreeRootModel {
	entityType: SharedViewsRootEntityType;
}
