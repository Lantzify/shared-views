import type { SharedViewsFolderStore } from './folder.store.js';
import { UmbContextToken } from '@umbraco-cms/backoffice/context-api';

export const SHARED_VIEWS_FOLDER_STORE_CONTEXT = new UmbContextToken<SharedViewsFolderStore>('SharedViewsFolderStore');
