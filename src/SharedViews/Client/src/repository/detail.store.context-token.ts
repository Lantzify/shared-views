import type { SharedViewsDetailStore } from './detail.store.js';
import { UmbContextToken } from '@umbraco-cms/backoffice/context-api';

export const SHARED_VIEWS_DETAIL_STORE_CONTEXT = new UmbContextToken<SharedViewsDetailStore>('SharedViewsDetailStore');
