import { SharedViewsService } from '../api/index.js';
import { SHARED_VIEWS_FOLDER_ENTITY_TYPE } from '../entity.js';
import { umbHttpClient } from '@umbraco-cms/backoffice/http-client';
import { UmbId } from '@umbraco-cms/backoffice/id';
import { UmbServerFilePathUniqueSerializer } from '@umbraco-cms/backoffice/server-file-system';
import type { UmbControllerHost } from '@umbraco-cms/backoffice/controller-api';
import type { UmbDetailDataSource } from '@umbraco-cms/backoffice/repository';
import { tryExecute } from '@umbraco-cms/backoffice/resources';
import type { UmbFolderModel } from '@umbraco-cms/backoffice/tree';

export class SharedViewsFolderServerDataSource implements UmbDetailDataSource<UmbFolderModel> {
	#host: UmbControllerHost;
	#serializer = new UmbServerFilePathUniqueSerializer();

	constructor(host: UmbControllerHost) {
		this.#host = host;
	}

	async createScaffold(preset: Partial<UmbFolderModel> = {}) {
		const data: UmbFolderModel = {
			entityType: SHARED_VIEWS_FOLDER_ENTITY_TYPE,
			unique: UmbId.new(),
			name: '',
			...preset,
		};

		return { data };
	}

	async read(unique: string) {
		const path = this.#serializer.toServerPath(unique);
		if (!path) throw new Error('Path is missing');

		const { data, error } = await tryExecute(
			this.#host,
			SharedViewsService.getSharedViewsFolderByPath({ client: umbHttpClient, path: { path } }),
		);

		if (error || !data) {
			return { error };
		}

		const folder: UmbFolderModel = {
			entityType: SHARED_VIEWS_FOLDER_ENTITY_TYPE,
			unique: this.#serializer.toUnique(data.path),
			name: data.name,
		};

		return { data: folder };
	}

	async create(model: UmbFolderModel, parentUnique: string | null = null) {
		if (!model.name) throw new Error('Name is missing');

		const parentPath = this.#serializer.toServerPath(parentUnique);
		const { data, error } = await tryExecute(
			this.#host,
			SharedViewsService.postSharedViewsFolder({
				client: umbHttpClient,
				body: { parent: parentPath ? { path: parentPath } : null, name: model.name },
			}),
		);

		// A created folder answers 201 with its path as the resource identifier, which the client hands back as the data.
		if (data && typeof data === 'string') {
			return this.read(this.#serializer.toUnique(decodeURIComponent(data)));
		}

		return { error };
	}

	async update(): Promise<never> {
		throw new Error('Updating is not supported');
	}

	async delete(unique: string) {
		const path = this.#serializer.toServerPath(unique);
		if (!path) throw new Error('Path is missing');

		return tryExecute(
			this.#host,
			SharedViewsService.deleteSharedViewsFolderByPath({ client: umbHttpClient, path: { path } }),
		);
	}
}
