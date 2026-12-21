import { SharedViewsService } from '../../api/index.js';
import { SharedViewsDetailServerDataSource } from '../../repository/detail.server.data-source.js';
import type { SharedViewsFileDetailModel } from '../../repository/types.js';
import { peekIfViewNotFound } from '../../repository/view-not-found.js';
import { umbHttpClient } from '@umbraco-cms/backoffice/http-client';
import { UmbServerFilePathUniqueSerializer, appendFileExtensionIfNeeded } from '@umbraco-cms/backoffice/server-file-system';
import type { UmbRenameServerFileDataSource } from '@umbraco-cms/backoffice/server-file-system';
import type { UmbControllerHost } from '@umbraco-cms/backoffice/controller-api';
import { UmbLocalizationController } from '@umbraco-cms/backoffice/localization-api';
import { tryExecute } from '@umbraco-cms/backoffice/resources';

export class SharedViewsRenameServerDataSource implements UmbRenameServerFileDataSource<SharedViewsFileDetailModel> {
	#host: UmbControllerHost;
	#detailDataSource: SharedViewsDetailServerDataSource;
	#serializer = new UmbServerFilePathUniqueSerializer();
	#localize: UmbLocalizationController;

	constructor(host: UmbControllerHost) {
		this.#host = host;
		this.#detailDataSource = new SharedViewsDetailServerDataSource(host);
		this.#localize = new UmbLocalizationController(host);
	}

	async rename(unique: string, name: string) {
		if (!unique) throw new Error('Unique is missing');
		if (!name) throw new Error('Name is missing');

		const path = this.#serializer.toServerPath(unique);
		if (!path) throw new Error('Path is missing');

		const { data, error } = await tryExecute(
			this.#host,
			SharedViewsService.putSharedViewsByPathRename({
				client: umbHttpClient,
				path: { path },
				body: { name: appendFileExtensionIfNeeded(name, '.cshtml') },
			}),
		);

		peekIfViewNotFound(this.#host, this.#localize, error);

		// A renamed file answers 201 with its new path as the resource identifier, which the client hands back as the data.
		if (data && typeof data === 'string') {
			return this.#detailDataSource.read(this.#serializer.toUnique(decodeURIComponent(data)));
		}

		return { error };
	}
}
