import { SHARED_VIEWS_WORKSPACE_CONTEXT } from './workspace.context-token.js';
import { css, customElement, html, nothing, state } from '@umbraco-cms/backoffice/external/lit';
import { UmbLitElement } from '@umbraco-cms/backoffice/lit-element';
import type { UmbCodeEditorElement } from '@umbraco-cms/backoffice/code-editor';

import '@umbraco-cms/backoffice/code-editor';

@customElement('shared-views-workspace-editor')
export class SharedViewsWorkspaceEditorElement extends UmbLitElement {
	@state()
	private _content?: string | null;

	#workspaceContext?: typeof SHARED_VIEWS_WORKSPACE_CONTEXT.TYPE;

	constructor() {
		super();

		this.consumeContext(SHARED_VIEWS_WORKSPACE_CONTEXT, (workspaceContext) => {
			this.#workspaceContext = workspaceContext;
			this.observe(workspaceContext?.content, (content) => {
				this._content = content;
			});
		});
	}

	#onCodeEditorInput(event: Event) {
		this.#workspaceContext?.setContent((event.target as UmbCodeEditorElement).code as string);
	}

	override render() {
		return html`
			<umb-entity-detail-workspace-editor>
				<umb-workspace-header-name-editable slot="header" readonly></umb-workspace-header-name-editable>
				<uui-box>${this.#renderCodeEditor()}</uui-box>
			</umb-entity-detail-workspace-editor>
		`;
	}

	#renderCodeEditor() {
		if (this._content === undefined) {
			return nothing;
		}

		return html`
			<umb-code-editor
				id="content"
				language="razor"
				.code=${this._content ?? ''}
				@input=${this.#onCodeEditorInput}></umb-code-editor>
		`;
	}

	static override styles = [
		css`
			:host {
				display: block;
				width: 100%;
				height: 100%;
			}

			umb-code-editor {
				--editor-height: calc(100dvh - 300px);
			}

			uui-box {
				min-height: calc(100dvh - 300px);
				margin: var(--uui-size-layout-1);
				--uui-box-default-padding: 0;
				/* remove header border bottom as code editor looks better in this box */
				--uui-color-divider-standalone: transparent;
			}
		`,
	];
}

export default SharedViewsWorkspaceEditorElement;

declare global {
	interface HTMLElementTagNameMap {
		'shared-views-workspace-editor': SharedViewsWorkspaceEditorElement;
	}
}
