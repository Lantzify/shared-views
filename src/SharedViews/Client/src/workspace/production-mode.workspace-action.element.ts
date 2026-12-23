import { css, customElement, html } from '@umbraco-cms/backoffice/external/lit';
import { UmbLitElement } from '@umbraco-cms/backoffice/lit-element';
import type { SharedViewsProductionModeWorkspaceAction } from './production-mode.workspace-action.js';

@customElement('shared-views-production-mode-workspace-action')
export class SharedViewsProductionModeWorkspaceActionElement extends UmbLitElement {
	api: SharedViewsProductionModeWorkspaceAction | undefined;

	override render() {
		return html`
			<uui-button @click=${() => this.api?.execute()} compact>
				<uui-tag look="outline" color="default">
					<umb-localize key="template_productionMode"></umb-localize>
				</uui-tag>
			</uui-button>
		`;
	}

	static override styles = [
		css`
			uui-tag {
				text-wrap: nowrap;
			}
		`,
	];
}

export { SharedViewsProductionModeWorkspaceActionElement as element };

declare global {
	interface HTMLElementTagNameMap {
		'shared-views-production-mode-workspace-action': SharedViewsProductionModeWorkspaceActionElement;
	}
}
