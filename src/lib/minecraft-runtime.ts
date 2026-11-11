import type { ProjectDocument, ProjectPage } from './project';
import { parseSliderNumber, validateSlider } from './slider-validation';
import { dropdownChoices } from './form-options';
import {
	transitionMinecraftNavigation,
	type MinecraftNavigationAction
} from './minecraft-navigation';

export type MinecraftModalSlot = { elementId: number } & (
	{ type: 'input' | 'toggle' | 'slider' } | { type: 'dropdown'; optionIndexes: number[] }
);
export type MinecraftModalValue = string | number | boolean;
export type CompiledMinecraftPage = {
	id: string;
	type: ProjectPage['type'];
	formSource: string;
	actions: MinecraftNavigationAction[];
	modalSlots: MinecraftModalSlot[];
	submitAction: MinecraftNavigationAction;
};

/** Ignore SDK noninteractive entries; preserve control IDs and original dropdown option indexes. */
export function mapMinecraftModalValues(
	slots: readonly MinecraftModalSlot[],
	values: readonly unknown[] | undefined
): Record<string, MinecraftModalValue> {
	if (!Array.isArray(values)) {
		throw new Error('The modal response has an unexpected number of control values.');
	}
	const mapped: Record<string, MinecraftModalValue> = {};
	let responseIndex = 0;
	for (const slot of slots) {
		while (responseIndex < values.length && values[responseIndex] === undefined) responseIndex++;
		if (responseIndex === values.length)
			throw new Error('The modal response has an unexpected number of control values.');
		const value = values[responseIndex++];
		const valid =
			slot.type === 'input'
				? typeof value === 'string'
				: slot.type === 'toggle'
					? typeof value === 'boolean'
					: slot.type === 'dropdown'
						? typeof value === 'number' &&
							Number.isInteger(value) &&
							value >= 0 &&
							value < slot.optionIndexes.length
						: typeof value === 'number' && Number.isFinite(value);
		if (!valid) throw new Error(`Invalid modal response for element ${slot.elementId}.`);
		mapped[String(slot.elementId)] =
			slot.type === 'dropdown'
				? slot.optionIndexes[value as number]
				: (value as MinecraftModalValue);
	}
	while (responseIndex < values.length && values[responseIndex] === undefined) responseIndex++;
	if (responseIndex !== values.length)
		throw new Error('The modal response has an unexpected number of control values.');
	return mapped;
}

function navigation(action: MinecraftNavigationAction): MinecraftNavigationAction {
	if (!['No action', 'Back', 'Open page'].includes(action.action)) {
		throw new Error('Unknown form navigation action.');
	}
	return { action: action.action, targetPage: action.targetPage };
}

/** Compile only active form content; Notes are editor annotations, never executable code. */
export function compileMinecraftPage(page: ProjectPage): CompiledMinecraftPage {
	const draft = page.draft;
	if (page.type !== draft.type) throw new Error(`Form type mismatch on page "${page.id}".`);
	const constructor =
		page.type === 'action'
			? 'ActionFormData'
			: page.type === 'modal'
				? 'ModalFormData'
				: 'MessageFormData';
	const lines = [`const form = new ${constructor}();`];
	const call = (method: string, ...args: unknown[]) => {
		lines.push(`form.${method}(${args.map((value) => JSON.stringify(value)).join(', ')});`);
	};
	const actions: MinecraftNavigationAction[] = [];
	const modalSlots: MinecraftModalSlot[] = [];
	call('title', draft.title);
	if (page.type !== 'modal') call('body', draft.body);
	else if (draft.body) call('label', draft.body);

	if (page.type === 'message') {
		call('button1', draft.button1.text);
		call('button2', draft.button2.text);
		actions.push(navigation(draft.button1), navigation(draft.button2));
	} else if (page.type === 'action') {
		for (const element of draft.actionElements) {
			if (element.type === 'button') {
				if (element.icon) call('button', element.label, element.icon);
				else call('button', element.label);
				actions.push(navigation(element));
			} else if (element.type === 'divider') call('divider');
			else call(element.type, element.label);
		}
	} else {
		const ids = new Set<number>();
		for (const element of draft.modalElements) {
			if (!Number.isSafeInteger(element.id) || element.id < 0 || ids.has(element.id)) {
				throw new Error(`Invalid or duplicate element ID on page "${page.id}".`);
			}
			ids.add(element.id);
			switch (element.type) {
				case 'divider':
					call('divider');
					break;
				case 'header':
				case 'label':
					call(element.type, element.label);
					break;
				case 'input':
					call('textField', element.label, element.placeholderText, {
						defaultValue: element.options?.defaultValue ?? '',
						tooltip: element.options?.tooltip
					});
					modalSlots.push({ elementId: element.id, type: 'input' });
					break;
				case 'toggle':
					call('toggle', element.label, {
						defaultValue: element.options?.defaultValue ?? false,
						tooltip: element.options?.tooltip
					});
					modalSlots.push({ elementId: element.id, type: 'toggle' });
					break;
				case 'dropdown': {
					const choices = dropdownChoices(element.items);
					const selected = choices.findIndex(
						(choice) => choice.index === element.options?.defaultValueIndex
					);
					if (selected < 0) {
						throw new Error(
							`Invalid dropdown options/default on page "${page.id}", element ${element.id}.`
						);
					}
					call(
						'dropdown',
						element.label,
						choices.map((choice) => choice.label),
						{
							defaultValueIndex: selected,
							tooltip: element.options?.tooltip
						}
					);
					modalSlots.push({
						elementId: element.id,
						type: 'dropdown',
						optionIndexes: choices.map((choice) => choice.index)
					});
					break;
				}
				case 'slider': {
					if (Object.values(validateSlider(element)).some(Boolean)) {
						throw new Error(`Invalid slider numbers on page "${page.id}", element ${element.id}.`);
					}
					call(
						'slider',
						element.label,
						parseSliderNumber(element.minimumValue),
						parseSliderNumber(element.maximumValue),
						{
							defaultValue: parseSliderNumber(element.options.defaultValue),
							valueStep: parseSliderNumber(element.options.valueStep),
							tooltip: element.options.tooltip
						}
					);
					modalSlots.push({ elementId: element.id, type: 'slider' });
					break;
				}
			}
		}
		call('submitButton', draft.submitLabel);
	}
	lines.push('return form;');
	return {
		id: page.id,
		type: page.type,
		formSource: lines.join('\n'),
		actions,
		modalSlots,
		submitAction: navigation(draft.submit)
	};
}

function validateNamespace(namespace: string): void {
	if (!/^[a-z]/.test(namespace) || /[^a-z0-9_]/.test(namespace) || namespace === 'minecraft') {
		throw new Error('Invalid Minecraft namespace.');
	}
}

/** Run as a player. An optional stable page ID overrides the configured entry page. */
export function minecraftOpenCommand(project: ProjectDocument, pageId?: string): string {
	validateNamespace(project.metadata.namespace);
	if (pageId !== undefined && !project.pages.some((page) => page.id === pageId)) {
		throw new Error(`Unknown form page: ${pageId}`);
	}
	return `/scriptevent ${project.metadata.namespace}:open${pageId === undefined ? '' : ` ${pageId}`}`;
}

export function buildMinecraftRuntime(project: ProjectDocument): string {
	const namespace = project.metadata.namespace;
	validateNamespace(namespace);
	const pages = project.pages.map(compileMinecraftPage);
	const ids = new Set(pages.map((page) => page.id));
	if (ids.size !== pages.length) throw new Error('Page IDs must be unique.');
	if (!ids.has(project.metadata.entryPageId))
		throw new Error('The configured entry page does not exist.');
	for (const page of pages) {
		for (const action of [...page.actions, ...(page.type === 'modal' ? [page.submitAction] : [])]) {
			if (action.action === 'Open page' && !ids.has(action.targetPage)) {
				throw new Error(`Page "${page.id}" links to missing page "${action.targetPage}".`);
			}
		}
	}
	const definitions = pages.map((page) => ({
		id: page.id,
		type: page.type,
		actions: page.actions,
		modalSlots: page.modalSlots,
		submitAction: page.submitAction
	}));
	const factories = pages
		.map(
			(page) =>
				`    case ${JSON.stringify(page.id)}: {\n${page.formSource
					.split('\n')
					.map((line) => `      ${line}`)
					.join('\n')}\n    }`
		)
		.join('\n');
	// These standalone pure helpers have no closure dependencies. Embedding their transpiled
	// bodies keeps the tested mapping/navigation behavior identical to the exported JavaScript.
	return `import { Player, system, world } from "@minecraft/server";
import { ActionFormData, ModalFormData, MessageFormData } from "@minecraft/server-ui";

// Target: Bedrock 1.26.60; server 2.10.0; server-ui 2.3.0.
// Open as a player: ${minecraftOpenCommand(project)} [pageId]
// Successful modal values are stored as JSON, keyed by stable element ID, in last_submission.
const namespace = ${JSON.stringify(namespace)};
const entryPageId = ${JSON.stringify(project.metadata.entryPageId)};
const submissionProperty = namespace + ":last_submission";
const sessionPrefix = namespace + ":form_session:";
const pages = new Map(${JSON.stringify(definitions)}.map(page => [page.id, page]));
const sessions = new Map();
const transitionNavigation = ${transitionMinecraftNavigation.toString()};
const mapModalValues = ${mapMinecraftModalValues.toString()};

function createForm(pageId) {
  switch (pageId) {
${factories}
    default: throw new Error("Unknown form page: " + pageId);
  }
}

function report(player, error) {
  const message = "[" + namespace + "] " + String(error instanceof Error ? error.message : error);
  console.warn(message);
  try { player.sendMessage(message); } catch { /* The player may have left. */ }
}

async function runSession(player, key, session) {
  try {
    while (sessions.get(key) === session) {
      const page = pages.get(session.state.pageId);
      if (!page) throw new Error("The requested page does not exist.");
      const response = await createForm(page.id).show(player);
      // Leaving invalidates the token. A late response must never navigate or save values.
      if (sessions.get(key) !== session) return;
      if (response.canceled) return; // Includes UserBusy: deliberately no automatic retry.
      let action;
      if (page.type === "modal") {
        const valuesByElementId = mapModalValues(page.modalSlots, response.formValues);
        const submission = JSON.stringify({ pageId: page.id, valuesByElementId });
        try {
          player.setDynamicProperty(submissionProperty, submission);
        } catch (error) {
          throw new Error("Could not store last_submission (storage or size limit). Nothing was truncated. " + String(error));
        }
        action = page.submitAction;
      } else {
        if (!Number.isInteger(response.selection) || response.selection < 0 ||
            response.selection >= page.actions.length) {
          throw new Error("The form returned an invalid button selection.");
        }
        action = page.actions[response.selection];
      }
      const next = transitionNavigation(session.state, action);
      if (!next) return;
      session.state = next;
    }
  } catch (error) {
    if (sessions.get(key) === session) report(player, error);
  } finally {
    if (sessions.get(key) === session) sessions.delete(key);
  }
}

world.afterEvents.playerLeave.subscribe(event => {
  sessions.delete(sessionPrefix + event.playerId);
});

system.afterEvents.scriptEventReceive.subscribe(event => {
  if (event.id !== namespace + ":open" || !(event.sourceEntity instanceof Player)) return;
  const player = event.sourceEntity;
  try {
    const key = sessionPrefix + player.id;
    if (sessions.has(key)) {
      report(player, "A form session is already open. Close it before opening another.");
      return;
    }
    const pageId = event.message.trim() || entryPageId;
    if (!pages.has(pageId)) {
      report(player, "Unknown form page: " + pageId);
      return;
    }
    const session = { state: { pageId, history: [] } };
    sessions.set(key, session);
    // runSession catches show rejections, response/storage failures and invalidates its token.
    void runSession(player, key, session);
  } catch (error) {
    report(player, error);
  }
});
`;
}
