import type { SharedViewsFileEntityType } from '../entity.js';

export interface SharedViewsFileDetailModel {
	entityType: SharedViewsFileEntityType;
	unique: string;
	name: string;
	content: string;
}
