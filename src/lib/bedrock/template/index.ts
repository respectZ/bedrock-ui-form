import {
	CommandPermissionLevel,
	CustomCommandParamType,
	CustomCommandStatus,
	Player,
	system
} from '@minecraft/server';
import { showPage } from './show';
import { pages } from './pages';

const NAMESPACE = '__NAMESPACE__';
const MAIN = '__MAIN__';
const PAGE_ENUM = `${NAMESPACE}:page`;
const SUBMISSION_PROPERTY = `${NAMESPACE}:last_submission`;

// Reported to the player only: `console` is undeclared under a typical Script API tsconfig (no DOM lib).
function report(player: Player, error: unknown) {
	if (player.isValid) {
		player.sendMessage(`[${NAMESPACE}] ${error instanceof Error ? error.message : String(error)}`);
	}
}

system.beforeEvents.startup.subscribe(({ customCommandRegistry }) => {
	customCommandRegistry.registerEnum(PAGE_ENUM, Object.keys(pages));
	// `/<namespace>:open [page]`; without a page, the entry page opens.
	customCommandRegistry.registerCommand(
		{
			name: `${NAMESPACE}:open`,
			description: 'Open a form page; defaults to the entry page.',
			permissionLevel: CommandPermissionLevel.GameDirectors,
			// An enum parameter's name must be the registered enum's name.
			optionalParameters: [{ name: PAGE_ENUM, type: CustomCommandParamType.Enum }]
		},
		(origin, page: string | undefined) => {
			// From NPC dialogue, the initiator is the player who talked to the NPC.
			const player = origin.initiator ?? origin.sourceEntity;
			if (!(player instanceof Player)) {
				return { status: CustomCommandStatus.Failure, message: 'Run this command as a player.' };
			}
			// Command callbacks run in read-only mode; forms are shown on the next tick.
			system.run(() => {
				showPage(player, pages, page ?? MAIN, SUBMISSION_PROPERTY).catch((error: unknown) =>
					report(player, error)
				);
			});
			return { status: CustomCommandStatus.Success };
		}
	);
});
