import { manifests as langManifests } from './lang/manifests.js';
import { manifests as treeManifests } from './tree/manifests.js';

export const manifests: Array<UmbExtensionManifest> = [...langManifests, ...treeManifests];
