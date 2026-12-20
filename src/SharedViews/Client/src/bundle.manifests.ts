import { manifests as langManifests } from './lang/manifests.js';
import { manifests as repositoryManifests } from './repository/manifests.js';
import { manifests as treeManifests } from './tree/manifests.js';
import { manifests as workspaceManifests } from './workspace/manifests.js';

export const manifests: Array<UmbExtensionManifest> = [
	...langManifests,
	...repositoryManifests,
	...treeManifests,
	...workspaceManifests,
];
