import { SharedViewsService } from '../api/index.js';
import { SHARED_VIEWS_FILE_ENTITY_TYPE } from '../entity.js';
import type { SharedViewsFileDetailModel } from './types.js';
import { umbHttpClient } from '@umbraco-cms/backoffice/http-client';
import { UmbServerFilePathUniqueSerializer, appendFileExtensionIfNeeded } from '@umbraco-cms/backoffice/server-file-system';
import { peekIfViewNotFound } from './view-not-found.js';
import type { UmbControllerHost } from '@umbraco-cms/backoffice/controller-api';
import type { UmbDetailDataSource } from '@umbraco-cms/backoffice/repository';
import { UmbLocalizationController } from '@umbraco-cms/backoffice/localization-api';
import { tryExecute } from '@umbraco-cms/backoffice/resources';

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

	async create(model: SharedViewsFileDetailModel, parentUnique: string | null = null) {
		if (!model.name) throw new Error('Name is missing');

		const parentPath = this.#serializer.toServerPath(parentUnique);
		const { data, error } = await tryExecute(
			this.#host,
			SharedViewsService.postSharedViews({
				client: umbHttpClient,
				body: {
					parent: parentPath ? { path: parentPath } : null,
					name: appendFileExtensionIfNeeded(model.name, '.cshtml'),
					content: model.content,
				},
			}),
		);

		// A created file answers 201 with its path as the resource identifier, which the client hands back as the data.
		if (data && typeof data === 'string') {
			return this.read(this.#serializer.toUnique(decodeURIComponent(data)));
		}

		return { error };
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

		peekIfViewNotFound(this.#host, this.#localize, error);

		return error ? { error } : this.read(model.unique);
	}

	async delete(unique: string) {
		const path = this.#serializer.toServerPath(unique);
		if (!path) throw new Error('Path is missing');

		const result = await tryExecute(
			this.#host,
			SharedViewsService.deleteSharedViewsByPath({ client: umbHttpClient, path: { path } }),
		);

		peekIfViewNotFound(this.#host, this.#localize, result.error);

		return result;
	}
}
