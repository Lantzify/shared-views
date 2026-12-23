import { SHARED_VIEWS_WORKSPACE_CONTEXT } from './workspace.context-token.js';
import { css, customElement, html, nothing, query, state } from '@umbraco-cms/backoffice/external/lit';
import { UmbLitElement } from '@umbraco-cms/backoffice/lit-element';
import { umbOpenModal } from '@umbraco-cms/backoffice/modal';
import { UMB_SERVER_CONTEXT } from '@umbraco-cms/backoffice/server';
import { UMB_TEMPLATE_QUERY_BUILDER_MODAL } from '@umbraco-cms/backoffice/template';
import type { UmbCodeEditorElement } from '@umbraco-cms/backoffice/code-editor';

import '@umbraco-cms/backoffice/code-editor';

// A copy of the CMS's getQuerySnippet, which the backoffice doesn't export.
const getQuerySnippet = (queryExpression: string) =>
	`\n@{\n\tvar selection = ${queryExpression};\n}\n<ul>\n\t@foreach (var item in selection)\n\t{\n\t\t<li>\n\t\t\t<a href="@item.Url()">@item.Name()</a>\n\t\t</li>\n\t}\n</ul>\n\n`;

@customElement('shared-views-workspace-editor')
export class SharedViewsWorkspaceEditorElement extends UmbLitElement {
	@state()
	private _content?: string | null;

	@state()
	private _isNew?: boolean;

	@query('umb-code-editor')
	private _codeEditor?: UmbCodeEditorElement;

	// Restricted until the server says it is not in Production mode, as the CMS's Partial View editor does.
	@state()
	private _isRestricted = true;

	#workspaceContext?: typeof SHARED_VIEWS_WORKSPACE_CONTEXT.TYPE;

	constructor() {
		super();

		this.consumeContext(UMB_SERVER_CONTEXT, (context) => {
			this.observe(context?.isProductionMode, (isProductionMode) => {
				this._isRestricted = isProductionMode !== false;
			});
		});

		this.consumeContext(SHARED_VIEWS_WORKSPACE_CONTEXT, (workspaceContext) => {
			this.#workspaceContext = workspaceContext;
			this.observe(workspaceContext?.content, (content) => {
				this._content = content;
			});
			this.observe(workspaceContext?.isNew, (isNew) => {
				this._isNew = isNew;
			});
		});
	}

	#onCodeEditorInput(event: Event) {
		this.#workspaceContext?.setContent((event.target as UmbCodeEditorElement).code as string);
	}

	async #openQueryBuilder() {
		const modalValue = await umbOpenModal(this, UMB_TEMPLATE_QUERY_BUILDER_MODAL).catch(() => undefined);
		if (modalValue?.value) {
			this._codeEditor?.insert(getQuerySnippet(modalValue.value));
		}
	}

	override render() {
		return html`
			<umb-entity-detail-workspace-editor>
				<umb-workspace-header-name-editable slot="header" ?readonly=${this._isNew === false || this._isRestricted}></umb-workspace-header-name-editable>
				<uui-box>
					<div slot="header" id="code-editor-menu-container">
						<uui-button
							look="secondary"
							id="query-builder-button"
							label=${this.localize.term('template_queryBuilder')}
							?disabled=${this._isRestricted}
							@click=${this.#openQueryBuilder}>
							<uui-icon name="icon-wand"></uui-icon>
							<umb-localize key="template_queryBuilder">Query builder</umb-localize>
						</uui-button>
					</div>
					${this.#renderCodeEditor()}
				</uui-box>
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
				?readonly=${this._isRestricted}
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

			#code-editor-menu-container {
				display: flex;
				justify-content: flex-end;
				gap: var(--uui-size-space-3);
				width: 100%;
			}

			#code-editor-menu-container uui-icon {
				margin-right: var(--uui-size-space-3);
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
