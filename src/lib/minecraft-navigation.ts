export type MinecraftNavigationAction = {
	action: 'No action' | 'Back' | 'Open page';
	targetPage: string;
};
export type MinecraftNavigationState = { pageId: string; history: string[] };

/** Cancellation and No action close the session. Back at the root also closes. */
export function transitionMinecraftNavigation(
	state: MinecraftNavigationState,
	action: MinecraftNavigationAction | undefined,
	canceled = false
): MinecraftNavigationState | null {
	if (canceled || !action || action.action === 'No action') return null;
	if (action.action === 'Back') {
		if (!state.history.length) return null;
		return { pageId: state.history[state.history.length - 1], history: state.history.slice(0, -1) };
	}
	if (action.action !== 'Open page' || !action.targetPage)
		throw new Error('Invalid form navigation action.');
	return { pageId: action.targetPage, history: [...state.history, state.pageId] };
}
