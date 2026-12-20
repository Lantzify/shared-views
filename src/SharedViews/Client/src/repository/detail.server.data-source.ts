import { SharedViewsService } from '../api/index.js';
import { SHARED_VIEWS_FILE_ENTITY_TYPE } from '../entity.js';
import type { SharedViewsFileDetailModel } from './types.js';
import { umbHttpClient } from '@umbraco-cms/backoffice/http-client';
import { UmbServerFilePathUniqueSerializer } from '@umbraco-cms/backoffice/server-file-system';
import type { UmbControllerHost } from '@umbraco-cms/backoffice/controller-api';
import type { UmbDetailDataSource } from '@umbraco-cms/backoffice/repository';
import { UmbLocalizationController } from '@umbraco-cms/backoffice/localization-api';
import { umbPeekError } from '@umbraco-cms/backoffice/notification';
import { UmbApiError, tryExecute } from '@umbraco-cms/backoffice/resources';

export class SharedViewsDetailServerDataSource implements UmbDetailDataSource<SharedViewsFileDetailModel> {
	#host: UmbControllerHost;
	#serializer = new UmbServerFilePathUniqueSerializer();
	#localize: UmbLocalizationController;

	constructor(host: UmbControllerHost) {
		this.#host = host;
		this.#localize = new UmbLocalizationController(host);
	}

	async createScaffold(preset: Partial<SharedViewsFileDetailModel> = {}) {
		const data: SharedViewsFileDetailModel = {
			entityType: SHARED_VIEWS_FILE_ENTITY_TYPE,
			unique: '',
			name: '',
			content: '',
			...preset,
		};

		return { data };
	}

	async create(): Promise<never> {
		throw new Error('Creating views arrives with the create action.');
	}

	async read(unique: string) {
		const path = this.#serializer.toServerPath(unique);
		if (!path) throw new Error('Path is missing');

		const { data, error } = await tryExecute(
			this.#host,
			SharedViewsService.getSharedViewsByPath({ client: umbHttpClient, path: { path } }),
		);

		if (error || !data) {
			return { error };
		}

		const file: SharedViewsFileDetailModel = {
			entityType: SHARED_VIEWS_FILE_ENTITY_TYPE,
			unique: this.#serializer.toUnique(data.path),
			name: data.name,
			content: data.content,
		};

		return { data: file };
	}

	async update(model: SharedViewsFileDetailModel) {
		const path = this.#serializer.toServerPath(model.unique);
		if (!path) throw new Error('Path is missing');

		const { error } = await tryExecute(
			this.#host,
			SharedViewsService.putSharedViewsByPath({ client: umbHttpClient, path: { path }, body: { content: model.content } }),
		);

		if (error && UmbApiError.isUmbApiError(error) && error.problemDetails?.status === 404) {
			// tryExecute raises no toast for a 404, and the interceptor drops the server's title, so a save of a file that is gone says why here.
			umbPeekError(this.#host, { headline: this.#localize.term('sharedViewsNotifications_viewNotFound'), message: '' });
		}

		return error ? { error } : this.read(model.unique);
	}

	async delete(): Promise<never> {
		throw new Error('Deleting views arrives with the delete action.');
	}
}
