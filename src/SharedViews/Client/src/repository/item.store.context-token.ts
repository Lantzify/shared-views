import type { SharedViewsItemStore } from './item.store.js';
import { UmbContextToken } from '@umbraco-cms/backoffice/context-api';

export const SHARED_VIEWS_ITEM_STORE_CONTEXT = new UmbContextToken<SharedViewsItemStore>('SharedViewsItemStore');
