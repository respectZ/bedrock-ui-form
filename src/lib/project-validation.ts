import type { ProjectDocument } from './project';
import type { ProjectAssets } from './project-assets';
import type { ProjectIssue } from './project-issues';
import { metadataErrors } from './project-metadata';
import { parseSliderNumber, validateSlider, type SliderValidationField } from './slider-validation';
import { isSafeTexturePath } from './texture-path';

const sliderLabels: Record<SliderValidationField, string> = {
	minimumValue: 'Minimum',
	maximumValue: 'Maximum',
	defaultValue: 'Default value',
	valueStep: 'Step'
};

export function validateProject(
	project: ProjectDocument,
	assets: Pick<ProjectAssets, 'url'>
): ProjectIssue[] {
	const issues: ProjectIssue[] = [];
	const issueCounts = new Map<string, number>();
	function add(
		code: string,
		message: string,
		context: Omit<ProjectIssue, 'id' | 'severity' | 'message'> = {},
		severity: ProjectIssue['severity'] = 'error'
	) {
		const base = JSON.stringify([
			code,
			context.pageId ?? null,
			context.elementId ?? null,
			context.textureId ?? null,
			context.button ?? null
		]);
		const count = issueCounts.get(base) ?? 0;
		issueCounts.set(base, count + 1);
		issues.push({ id: `${base}:${count}`, severity, message, ...context });
	}

	const metadataLabels = {
		name: 'Project name',
		namespace: 'Namespace',
		version: 'Version',
		entryPageId: 'Entry page',
		targetVersion: 'Target version',
		description: 'Description'
	};
	for (const [key, error] of Object.entries(metadataErrors(project.metadata))) {
		const field = metadataLabels[key as keyof typeof metadataLabels];
		add(`metadata.${key}`, `${field}: ${error}`, { field });
	}
	if (!project.pages.length) add('pages.empty', 'Add at least one page.', { field: 'Pages' });
	const pageIds = new Set(project.pages.map((page) => page.id));
	if (!project.metadata.entryPageId || !pageIds.has(project.metadata.entryPageId)) {
		add('metadata.entryPageId', 'Entry page: select an existing page.', { field: 'Entry page' });
	}
	const seenPageIds = new Set<string>();
	const textureIds = new Set<string>();
	const texturePaths = new Set<string>();
	for (const texture of project.textures) {
		if (!texture.id || textureIds.has(texture.id))
			add(`texture.id.${texture.id}`, `Texture “${texture.name}” must have a unique nonempty ID.`, {
				textureId: texture.id,
				field: 'Texture ID'
			});
		textureIds.add(texture.id);
		if (!isSafeTexturePath(texture.path))
			add(
				`texture.path.unsafe.${texture.id}`,
				`Texture “${texture.name}”: use a safe relative PNG path without traversal or backslashes.`,
				{ textureId: texture.id, field: 'Texture path' }
			);
		const normalized = texture.path.toLowerCase();
		if (texturePaths.has(normalized))
			add(
				`texture.path.duplicate.${texture.id}`,
				`Texture path “${texture.path}” duplicates another path (paths are case-insensitive).`,
				{ textureId: texture.id, field: 'Texture path' }
			);
		texturePaths.add(normalized);
		if (!texture.assetId || !assets.url(texture.assetId))
			add(
				`texture.asset.${texture.id}`,
				`Texture “${texture.name}” is missing its image asset. Import the PNG again.`,
				{ textureId: texture.id, field: 'Texture asset' }
			);
	}

	const edges = new Map<string, Set<string>>();
	for (const page of project.pages) {
		const pageContext = { pageId: page.id };
		if (!page.name.trim())
			add('page.name', 'Enter a page name.', { ...pageContext, field: 'Page name' });
		if (!page.id || seenPageIds.has(page.id))
			add('page.id', `Page “${page.name}” must have a unique nonempty ID.`, {
				...pageContext,
				field: 'Page ID'
			});
		seenPageIds.add(page.id);
		const targets = edges.get(page.id) ?? new Set<string>();
		edges.set(page.id, targets);
		function action(
			value: { action: string; targetPage: string },
			key: string,
			label: string,
			context: Pick<ProjectIssue, 'elementId' | 'button'> = {}
		) {
			if (value.action !== 'Open page') return;
			if (!pageIds.has(value.targetPage)) {
				add(`target.${key}`, `${label}: Target page must refer to an existing page.`, {
					...pageContext,
					...context,
					field: 'Target page'
				});
			} else targets.add(value.targetPage);
		}
		if (page.type === 'message') {
			action(page.draft.button1, 'button1', 'Button 1', { button: 'button1' });
			action(page.draft.button2, 'button2', 'Button 2', { button: 'button2' });
		} else if (page.type === 'action') {
			for (const element of page.draft.actionElements) {
				if (element.type !== 'button') continue;
				action(element, 'button', element.name, { elementId: element.id });
				const texture = project.textures.find((texture) => texture.path === element.icon);
				if (element.icon && (!texture || !assets.url(texture.assetId))) {
					add('button.icon', `Button “${element.name}” references a missing texture.`, {
						...pageContext,
						elementId: element.id,
						field: 'Icon',
						blocksPreview: true
					});
				}
			}
		} else if (page.type === 'modal') {
			action(page.draft.submit, 'submit', 'Submit', { button: 'submit' });
			for (const element of page.draft.modalElements) {
				const context = { ...pageContext, elementId: element.id };
				if (element.type === 'slider') {
					const errors = validateSlider(element);
					for (const field of Object.keys(errors) as SliderValidationField[]) {
						if (errors[field])
							add(`slider.${field}`, `${sliderLabels[field]}: ${errors[field]}`, {
								...context,
								field: sliderLabels[field],
								blocksPreview: true
							});
					}
					if (!Object.values(errors).some(Boolean)) {
						const minimum = parseSliderNumber(element.minimumValue)!;
						const value = parseSliderNumber(element.options.defaultValue)!;
						const step = parseSliderNumber(element.options.valueStep)!;
						const position = (value - minimum) / step;
						if (!Number.isFinite(position) || Math.abs(position - Math.round(position)) > 1e-8) {
							add(
								'slider.alignment',
								'Default value is not aligned with Step from Minimum; Bedrock may round it.',
								{ ...context, field: 'Default value' },
								'warning'
							);
						}
					}
				} else if (element.type === 'dropdown') {
					if (!element.items.some((item) => item.trim()))
						add('dropdown.items', 'Options: enter at least one nonblank option.', {
							...context,
							field: 'Options',
							blocksPreview: true
						});
					const index = element.options?.defaultValueIndex;
					if (
						index === undefined ||
						!Number.isInteger(index) ||
						index < 0 ||
						index >= element.items.length ||
						!element.items[index]?.trim()
					) {
						add('dropdown.default', 'Default option: select a nonblank option.', {
							...context,
							field: 'Default option',
							blocksPreview: true
						});
					}
				}
			}
		}
	}

	if (pageIds.has(project.metadata.entryPageId)) {
		const reachable = new Set<string>();
		const pending = [project.metadata.entryPageId];
		while (pending.length) {
			const id = pending.pop()!;
			if (reachable.has(id)) continue;
			reachable.add(id);
			for (const target of edges.get(id) ?? []) if (!reachable.has(target)) pending.push(target);
		}
		for (const page of project.pages)
			if (!reachable.has(page.id)) {
				add(
					'page.unreachable',
					`Page “${page.name}” cannot be reached from the entry page.`,
					{ pageId: page.id },
					'warning'
				);
			}
	}
	return issues;
}
