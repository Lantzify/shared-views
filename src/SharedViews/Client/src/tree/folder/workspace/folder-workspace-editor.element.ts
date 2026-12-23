import { SHARED_VIEWS_FOLDER_WORKSPACE_CONTEXT } from './folder-workspace.context-token.js';
import { customElement, html } from '@umbraco-cms/backoffice/external/lit';
import { UmbLitElement } from '@umbraco-cms/backoffice/lit-element';

@customElement('shared-views-folder-workspace-editor')
export class SharedViewsFolderWorkspaceEditorElement extends UmbLitElement {
	constructor() {
		super();

		this.consumeContext(SHARED_VIEWS_FOLDER_WORKSPACE_CONTEXT, (workspaceContext) => {
			workspaceContext?.nameWriteGuard.addRule({
				unique: 'UMB_SERVER_PREVENT_FILE_SYSTEM_FOLDER_RENAME',
				permitted: false,
				message: 'It is not possible to change the name of a Views folder.',
			});
		});
	}

	override render() {
		return html`<umb-folder-workspace-editor></umb-folder-workspace-editor>`;
	}
}

export default SharedViewsFolderWorkspaceEditorElement;
