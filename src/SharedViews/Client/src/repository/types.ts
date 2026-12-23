import type { SharedViewsFileEntityType, SharedViewsFolderEntityType } from '../entity.js';

export interface SharedViewsFileDetailModel {
	entityType: SharedViewsFileEntityType;
	unique: string;
	name: string;
	content: string;
}

export interface SharedViewsItemModel {
	entityType: SharedViewsFileEntityType | SharedViewsFolderEntityType;
	unique: string;
	parentUnique: string | null;
	name: string;
	isFolder: boolean;
}
