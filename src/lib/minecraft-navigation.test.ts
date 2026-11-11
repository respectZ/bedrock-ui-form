import assert from 'node:assert/strict';
import { test } from 'node:test';
import { transitionMinecraftNavigation } from './minecraft-navigation';
test('Open page follows stable IDs, Back pops history, and transitions do not mutate prior state', () => {
	const root = { pageId: 'root', history: [] as string[] };
	const settings = transitionMinecraftNavigation(root, {
		action: 'Open page',
		targetPage: 'settings'
	});
	assert.deepEqual(settings, { pageId: 'settings', history: ['root'] });
	assert.ok(settings);
	const confirmation = transitionMinecraftNavigation(settings, {
		action: 'Open page',
		targetPage: 'confirmation'
	});
	assert.ok(confirmation);
	assert.deepEqual(
		transitionMinecraftNavigation(confirmation, { action: 'Back', targetPage: '' }),
		settings
	);
	assert.deepEqual(
		transitionMinecraftNavigation(settings, { action: 'Back', targetPage: '' }),
		root
	);
	assert.deepEqual(root, { pageId: 'root', history: [] });
	assert.deepEqual(confirmation, { pageId: 'confirmation', history: ['root', 'settings'] });
});

test('canceling, No action, and Back at root close rather than retrying or reopening', () => {
	const root = { pageId: 'root', history: [] };
	const child = { pageId: 'settings', history: ['root'] };
	assert.equal(transitionMinecraftNavigation(root, { action: 'Back', targetPage: '' }), null);
	assert.equal(
		transitionMinecraftNavigation(child, { action: 'No action', targetPage: 'root' }),
		null
	);
	assert.equal(
		transitionMinecraftNavigation(child, { action: 'Open page', targetPage: 'root' }, true),
		null
	);
	assert.equal(transitionMinecraftNavigation(child, undefined, true), null);
	assert.throws(
		() => transitionMinecraftNavigation(root, { action: 'Open page', targetPage: '' }),
		/Invalid form navigation/
	);
});
