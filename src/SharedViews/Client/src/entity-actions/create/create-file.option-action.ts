import { SHARED_VIEWS_FILE_ENTITY_TYPE } from '../../entity.js';
import { UmbEntityCreateOptionActionBase } from '@umbraco-cms/backoffice/entity-create-option-action';

export class SharedViewsCreateFileOptionAction extends UmbEntityCreateOptionActionBase {
	override async getHref() {
		return `section/settings/workspace/${SHARED_VIEWS_FILE_ENTITY_TYPE}/create/parent/${this.args.entityType}/${this.args.unique || 'null'}`;
	}
}

export { SharedViewsCreateFileOptionAction as api };
