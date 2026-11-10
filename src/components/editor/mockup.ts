import type { MessageFormData, ModalFormData } from '#lib/model.ts';

// Shared by the preview and inspector so the mockup displays the same values in both.
export const modalForm = {
	type: 'modal',
	title: 'Player settings',
	elements: [
		{
			type: 'input',
			label: 'Display name',
			placeholderText: 'mystery',
			options: { defaultValue: '', tooltip: 'The name shown to other players.' }
		},
		{
			type: 'dropdown',
			label: 'Game mode',
			items: ['Survival', 'Creative', 'Adventure'],
			options: { defaultValueIndex: 0, tooltip: 'Choose your game mode.' }
		},
		{
			type: 'toggle',
			label: 'Show coordinates',
			options: { defaultValue: false, tooltip: 'Display your position in the world.' }
		},
		{
			type: 'slider',
			label: 'Render distance',
			minimumValue: 2,
			maximumValue: 16,
			options: { defaultValue: 2, valueStep: 1, tooltip: 'View distance in chunks.' }
		}
	]
} satisfies ModalFormData;

export const messageForm = {
	type: 'message',
	title: 'Return to spawn?',
	body: 'You will leave your current location and return to the world spawn. Continue?',
	btn1: 'Return to spawn',
	btn2: 'Cancel'
} satisfies MessageFormData;

export const textures = [
	{
		name: 'Amethyst Shard',
		path: 'textures/items/amethyst_shard.png',
		src: '/textures/amethyst_shard.png'
	},
	{
		name: 'Custom Shard',
		path: 'textures/custom/amethyst_shard.png',
		src: '/textures/amethyst_shard.png'
	}
];

export const pageOptions = [
	{ value: 'action', label: 'ActionForm 1' },
	{ value: 'modal', label: 'ModalForm 2' },
	{ value: 'message', label: 'MessageForm 3' }
];
