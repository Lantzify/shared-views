import { UmbLocalizationController } from '@umbraco-cms/backoffice/localization-api';
import { umbInfoModal } from '@umbraco-cms/backoffice/modal';
import { UmbWorkspaceActionBase } from '@umbraco-cms/backoffice/workspace';

// A copy of the CMS's templating Production mode action, which the backoffice doesn't export.
export class SharedViewsProductionModeWorkspaceAction extends UmbWorkspaceActionBase {
	#localize = new UmbLocalizationController(this);

	override async execute() {
		await umbInfoModal(this, {
			headline: this.#localize.term('template_productionMode'),
			content: this.#localize.term('template_runtimeModeProduction'),
		}).catch(() => undefined);
	}
}

export { SharedViewsProductionModeWorkspaceAction as api };
