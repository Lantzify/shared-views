import type { UmbControllerHost } from '@umbraco-cms/backoffice/controller-api';
import type { UmbLocalizationController } from '@umbraco-cms/backoffice/localization-api';
import { umbPeekError } from '@umbraco-cms/backoffice/notification';
import { UmbApiError } from '@umbraco-cms/backoffice/resources';

// tryExecute raises no toast for a 404, and the interceptor drops the server's title, so a write to a file that is gone says why here.
export function peekIfViewNotFound(host: UmbControllerHost, localize: UmbLocalizationController, error: unknown) {
	if (error && UmbApiError.isUmbApiError(error) && error.problemDetails?.status === 404) {
		umbPeekError(host, { headline: localize.term('sharedViewsNotifications_viewNotFound'), message: '' });
	}
}
