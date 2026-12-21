export const SUPPORTED_TARGET_VERSION = '1.26.60';

export type ProjectMetadata = {
	name: string;
	namespace: string;
	description: string;
	version: string;
	entryPageId: string;
	targetVersion: string;
	hashSeed: number;
};

export function createProjectMetadata(
	name = 'Untitled project',
	namespace = 'my_ui'
): ProjectMetadata {
	return {
		name,
		namespace,
		description: '',
		version: '1.0.0',
		entryPageId: '',
		targetVersion: SUPPORTED_TARGET_VERSION,
		hashSeed: Math.floor(Math.random() * 0xffffffff)
	};
}

export function suggestNamespace(name: string) {
	const value = name
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '_')
		.replace(/^_+|_+$/g, '');
	return /^[a-z]/.test(value) ? value : value ? `ui_${value}` : '';
}

export function metadataErrors(
	metadata: ProjectMetadata
): Partial<Record<keyof ProjectMetadata, string>> {
	const errors: Partial<Record<keyof ProjectMetadata, string>> = {};
	if (!metadata.name.trim()) errors.name = 'Enter a project name.';
	if (!/^[a-z][a-z0-9_]*$/.test(metadata.namespace) || metadata.namespace === 'minecraft') {
		errors.namespace =
			'Use lowercase letters, digits and underscores, starting with a letter. Do not use minecraft.';
	}
	if (
		!/^\d+\.\d+\.\d+$/.test(metadata.version) ||
		metadata.version.split('.').some((part) => !Number.isSafeInteger(Number(part)))
	) {
		errors.version = 'Use three nonnegative whole numbers, such as 1.0.0.';
	}
	if (metadata.targetVersion !== SUPPORTED_TARGET_VERSION)
		errors.targetVersion = `Only Bedrock ${SUPPORTED_TARGET_VERSION} is supported.`;
	return errors;
}
