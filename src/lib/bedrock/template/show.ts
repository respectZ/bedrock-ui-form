import type { Player } from '@minecraft/server';
import { ActionFormData, MessageFormData, ModalFormData } from '@minecraft/server-ui';
import type { BedrockPage } from './types';

const openPlayers = new WeakSet<Player>();
const translate = (key: string) => ({ translate: key });

type ModalValue = boolean | number | string;
/** One entry per interactive control, in display order. */
type ModalSlot = { id: number; optionIndexes?: number[] };

/** Maps SDK values to stable element IDs; dropdowns report original editor option indexes. */
function valuesByElementId(
	slots: ModalSlot[],
	formValues: (ModalValue | undefined)[]
): Record<string, ModalValue> {
	// Labels, headers and dividers may occupy undefined entries in the response.
	const values = formValues.filter((value): value is ModalValue => value !== undefined);
	if (values.length !== slots.length) {
		throw new Error('The modal response has an unexpected number of control values.');
	}
	const mapped: Record<string, ModalValue> = {};
	slots.forEach((slot, index) => {
		const value = values[index];
		mapped[slot.id] = slot.optionIndexes ? slot.optionIndexes[value as number] : value;
	});
	return mapped;
}

export async function showPage<T extends Record<string, BedrockPage>>(
	player: Player,
	pages: T,
	startPage: keyof T,
	submissionProperty: string
): Promise<void> {
	if (!player.isValid || openPlayers.has(player)) {
		return;
	}
	openPlayers.add(player);

	try {
		const history = [startPage];
		while (player.isValid && history.length > 0) {
			const id = history[history.length - 1];
			const page = pages[id];

			switch (page.type) {
				case 'action':
					{
						const form = new ActionFormData();
						if (page.title) {
							form.title(translate(page.title));
						}
						if (page.body) {
							form.body(translate(page.body));
						}
						const actions: Array<(() => void) | undefined> = [];
						for (const element of page.actionElements) {
							switch (element.type) {
								case 'header':
									form.header(translate(element.label));
									break;
								case 'label':
									form.label(translate(element.label));
									break;
								case 'divider':
									form.divider();
									break;
								case 'button':
									form.button(translate(element.label), element.icon);
									actions.push(() => {
										switch (element.action) {
											case 'Back':
												history.pop();
												break;
											case 'Open page':
												history.push(element.targetPage);
												break;
											case 'No action':
												history.length = 0;
										}
									});
									break;
							}
						}
						const { canceled, selection } = await form.show(player);
						if (canceled || selection === undefined) {
							return;
						}
						actions[selection]?.();
					}
					break;
				case 'message':
					{
						const form = new MessageFormData();
						if (page.title) {
							form.title(translate(page.title));
						}
						if (page.body) {
							form.body(translate(page.body));
						}
						form.button1(translate(page.button1.text));
						form.button2(translate(page.button2.text));
						const { canceled, selection } = await form.show(player);
						if (canceled || selection === undefined) {
							return;
						}
						const buttons = [page.button1, page.button2];
						const selected = buttons[selection];
						switch (selected.action) {
							case 'Back':
								history.pop();
								break;
							case 'Open page':
								history.push(selected.targetPage);
								break;
							case 'No action':
								return;
						}
					}
					break;
				case 'modal':
					{
						const form = new ModalFormData();
						if (page.title) {
							form.title(translate(page.title));
						}
						const slots: ModalSlot[] = [];
						for (const element of page.modalElements) {
							switch (element.type) {
								case 'divider':
									form.divider();
									break;
								case 'header':
									form.header(translate(element.label));
									break;
								case 'label':
									form.label(translate(element.label));
									break;
								case 'input':
									form.textField(translate(element.label), translate(element.placeholderText), {
										defaultValue: element.options?.defaultValue,
										tooltip: element.options?.tooltip
											? translate(element.options.tooltip)
											: undefined
									});
									slots.push({ id: element.id });
									break;
								case 'dropdown':
									form.dropdown(
										translate(element.label),
										element.items.map((item) => translate(item)),
										{
											defaultValueIndex: element.options?.defaultValueIndex,
											tooltip: element.options?.tooltip
												? translate(element.options.tooltip)
												: undefined
										}
									);
									slots.push({ id: element.id, optionIndexes: element.optionIndexes });
									break;
								case 'toggle':
									form.toggle(translate(element.label), {
										defaultValue: element.options?.defaultValue,
										tooltip: element.options?.tooltip
											? translate(element.options.tooltip)
											: undefined
									});
									slots.push({ id: element.id });
									break;
								case 'slider':
									form.slider(
										translate(element.label),
										element.minimumValue,
										element.maximumValue,
										{
											defaultValue: element.options?.defaultValue,
											tooltip: element.options?.tooltip
												? translate(element.options.tooltip)
												: undefined,
											valueStep: element.options?.valueStep
										}
									);
									slots.push({ id: element.id });
									break;
							}
						}
						if (page.submit.text) {
							form.submitButton(translate(page.submit.text));
						}
						const { canceled, formValues } = await form.show(player);
						if (canceled || !formValues) {
							return;
						}
						player.setDynamicProperty(
							submissionProperty,
							JSON.stringify({
								pageId: String(id),
								valuesByElementId: valuesByElementId(slots, formValues)
							})
						);
						// TODO: Support custom action
						switch (page.submit.action) {
							case 'Back':
								history.pop();
								break;
							case 'Open page':
								history.push(page.submit.targetPage);
								break;
							case 'No action':
								return;
						}
					}
					break;
			}
		}
	} finally {
		openPlayers.delete(player);
	}
}
