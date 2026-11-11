<script lang="ts">
	import { Dialog, Portal } from '@skeletonlabs/skeleton-svelte';
	import { minecraftOpenCommand } from '#lib/minecraft-runtime.ts';
	import { metadataErrors } from '#lib/project-metadata.ts';
	import type { ProjectDocument } from '#lib/project.ts';

	let {
		project,
		returnFocusTo,
		onclose
	}: {
		project: ProjectDocument;
		returnFocusTo: HTMLElement | null;
		onclose: () => void;
	} = $props();
	let selectedPageId = $state('');
	let commandInput = $state<HTMLTextAreaElement>();
	let copying = $state(false);
	let feedback = $state<{ command: string; message: string; error: boolean } | null>(null);
	const id = $props.id();
	let namespaceError = $derived(metadataErrors(project.metadata).namespace);
	let entryPage = $derived(project.pages.find((page) => page.id === project.metadata.entryPageId));
	let selectedPage = $derived(project.pages.find((page) => page.id === selectedPageId));
	let commandError = $derived(
		namespaceError
			? `Launch command unavailable: fix the namespace in Project settings. ${namespaceError}`
			: !selectedPage && !entryPage
				? 'Launch command unavailable: choose an existing page below or set an entry page in Project settings.'
				: ''
	);
	let command = $derived(commandError ? '' : minecraftOpenCommand(project, selectedPage?.id));
	let visibleFeedback = $derived(feedback?.command === command ? feedback : null);
	let submissionProperty = $derived(
		namespaceError ? 'namespace:last_submission' : `${project.metadata.namespace}:last_submission`
	);

	function selectCommand() {
		commandInput?.focus();
		commandInput?.select();
	}

	async function copyCommand() {
		if (!command || copying) return;
		const copiedCommand = command;
		feedback = null;
		if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
			feedback = {
				command: copiedCommand,
				message: 'Clipboard access is unavailable. Select the launch command and copy it manually.',
				error: true
			};
			selectCommand();
			return;
		}
		copying = true;
		try {
			await navigator.clipboard.writeText(copiedCommand);
			feedback = { command: copiedCommand, message: 'Launch command copied.', error: false };
		} catch {
			feedback = {
				command: copiedCommand,
				message: 'The launch command could not be copied. Select it and copy it manually.',
				error: true
			};
			if (command === copiedCommand) selectCommand();
		} finally {
			copying = false;
		}
	}
</script>

<Dialog
	open
	onOpenChange={(details) => {
		if (!details.open) onclose();
	}}
	initialFocusEl={() => document.getElementById(`${id}-import-section`)}
	finalFocusEl={() => returnFocusTo}
>
	<Portal>
		<Dialog.Backdrop class="minecraft-guide-backdrop" />
		<Dialog.Positioner class="minecraft-guide-positioner">
			<Dialog.Content class="minecraft-guide">
				<Dialog.Title class="minecraft-guide-heading">Use in Minecraft</Dialog.Title>
				<Dialog.Description class="sr-only">
					Import the exported add-on, launch a form and use its navigation and submission data.
				</Dialog.Description>
				<div class="minecraft-guide-body">
					<section id={`${id}-import-section`} aria-labelledby={`${id}-import`} tabindex="-1">
						<h3 id={`${id}-import`}>Import and activate</h3>
						<ol>
							<li>
								Export this project as a <code>.mcaddon</code>, then open that file with Minecraft
								Bedrock and wait for the import to finish.
							</li>
							<li>
								In your world's settings, activate the generated behavior pack under Behavior Packs.
								If the export includes a resource pack for textures, activate it under Resource
								Packs too.
							</li>
							<li>
								Enable cheats and use a player account with operator permission to run the launch
								command.
							</li>
						</ol>
						<p>
							Target: Bedrock 1.26.60 with stable <code>@minecraft/server</code> 2.10.0 and
							<code>@minecraft/server-ui</code> 2.3.0. No experimental toggles are required.
						</p>
					</section>

					<section aria-labelledby={`${id}-launch`}>
						<h3 id={`${id}-launch`}>Launch</h3>
						<label>
							Start page
							<select
								class="select"
								value={selectedPage?.id ?? ''}
								onchange={(event) => {
									selectedPageId = event.currentTarget.value;
									feedback = null;
								}}
							>
								<option value=""
									>Configured entry page{entryPage
										? ` — ${entryPage.name} (${entryPage.id})`
										: ' — not configured'}</option
								>
								{#each project.pages as page (page.id)}
									<option value={page.id}>{page.name} ({page.id})</option>
								{/each}
							</select>
						</label>
						<p>
							Default uses the entry page in Project settings. Choosing a page adds its stable page
							ID to the command without changing that setting.
						</p>
						<label>
							Launch command
							<textarea
								class="command textarea"
								bind:this={commandInput}
								value={command}
								readonly
								rows="2"
								spellcheck="false"
								aria-invalid={!!commandError}
								aria-describedby={commandError ? `${id}-command-error` : `${id}-command-help`}
							></textarea>
						</label>
						{#if commandError}
							<p class="failure" id={`${id}-command-error`} role="alert">{commandError}</p>
						{/if}
						<div class="command-actions">
							<button
								type="button"
								class="btn preset-filled-brand"
								disabled={!command || copying}
								onclick={copyCommand}>{copying ? 'Copying…' : 'Copy command'}</button
							>
						</div>
						<p id={`${id}-command-help`}>
							Run this in Minecraft chat as the player who should see the form, not from the server
							console or a command block. You can also select and copy the command manually.
						</p>
						<p
							class:failure={visibleFeedback?.error}
							role="status"
							aria-live="polite"
							aria-atomic="true"
						>
							{visibleFeedback?.message ?? ''}
						</p>
					</section>

					<section aria-labelledby={`${id}-behavior`}>
						<h3 id={`${id}-behavior`}>Navigation and results</h3>
						<ul>
							<li>
								<strong>No action</strong> or canceling a form closes the session.
								<strong>Back</strong> returns to the previous page; Back at the root closes it.
							</li>
							<li>
								Each player has a separate navigation stack. Opening a page pushes the current page
								onto that player's stack.
							</li>
							<li>
								A successful modal submission stores JSON in the player's <code
									>{submissionProperty}</code
								>
								dynamic property. It contains <code>pageId</code> and
								<code>valuesByElementId</code>, keyed by stable element IDs.
							</li>
							<li>
								Dropdown values are the original zero-based option indexes, not labels. Duplicate
								labels keep their distinct option identities.
							</li>
							<li>Notes are editor-only and are not executed.</li>
						</ul>
					</section>

					<section aria-labelledby={`${id}-updates`}>
						<h3 id={`${id}-updates`}>Update an installed add-on</h3>
						<p>
							Keep using the same saved project to preserve its pack identities. Increase the
							project version in Project settings before exporting and importing an update, then
							check that the updated packs are active in your world.
						</p>
						<p>
							Changing the namespace changes the launch identifier and submission property key.
							Update any commands or integrations that use them.
						</p>
					</section>
				</div>
				<div class="minecraft-guide-actions">
					<button type="button" class="btn hover:preset-tonal" onclick={onclose}>Close</button>
				</div>
			</Dialog.Content>
		</Dialog.Positioner>
	</Portal>
</Dialog>

<style>
	:global(.minecraft-guide-backdrop) {
		position: fixed;
		inset: 0;
		z-index: 70;
		background: #0008;
	}
	:global(.minecraft-guide-positioner) {
		position: fixed;
		inset: 0;
		z-index: 70;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 16px;
	}
	:global(.minecraft-guide) {
		display: flex;
		width: 560px;
		max-width: 100%;
		max-height: calc(100dvh - 32px);
		flex-direction: column;
		overflow: hidden;
		border: 1px solid var(--color-surface-600);
		border-radius: 8px;
		background: var(--color-surface-900);
		color: var(--color-surface-50);
		box-shadow: 0 12px 36px #0006;
		font:
			12px system-ui,
			sans-serif;
	}
	:global(.minecraft-guide-heading) {
		flex-shrink: 0;
		padding: 18px 20px;
		border-bottom: 1px solid var(--color-surface-700);
		font-size: 14px;
		font-weight: 600;
	}
	.minecraft-guide-body {
		display: flex;
		min-height: 0;
		flex-direction: column;
		gap: 22px;
		overflow-y: auto;
		padding: 20px;
		line-height: 1.6;
		overflow-wrap: anywhere;
	}
	section {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 10px;
	}
	h3 {
		font-size: 12px;
		font-weight: 600;
	}
	ol,
	ul {
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding-left: 18px;
	}
	ol {
		list-style-type: decimal;
	}
	ul {
		list-style-type: disc;
	}
	code,
	.command {
		font-family: ui-monospace, monospace;
	}
	label {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 6px;
	}
	.select,
	.textarea {
		width: 100%;
		min-width: 0;
		border: 1px solid var(--color-surface-600);
		border-radius: 4px;
		padding: 7px 9px;
		background: var(--color-surface-950);
		font-size: inherit;
		color: inherit;
	}
	.select {
		font-family: inherit;
	}
	.textarea {
		resize: vertical;
	}
	.command-actions {
		display: flex;
		justify-content: flex-start;
	}
	.failure {
		color: var(--color-error-300);
	}
	.minecraft-guide-actions {
		display: flex;
		flex-shrink: 0;
		justify-content: flex-end;
		padding: 14px 20px;
		border-top: 1px solid var(--color-surface-700);
	}
	.btn {
		min-height: 32px;
		border-radius: 5px;
		padding: 6px 12px;
		font-size: 12px;
		cursor: pointer;
	}
	.btn:disabled {
		cursor: not-allowed;
		opacity: 0.5;
	}
	button:focus-visible,
	select:focus-visible,
	textarea:focus-visible {
		outline: 2px solid var(--color-primary-400);
		outline-offset: 2px;
	}
</style>
