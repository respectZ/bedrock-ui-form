export function isSafeTexturePath(path: string) {
	return (
		path === path.trim() &&
		/\.png$/i.test(path) &&
		!/[\\:*?"<>|\p{Cc}]/u.test(path) &&
		path
			.split('/')
			.every(
				(part) =>
					part !== '' &&
					part !== '.' &&
					part !== '..' &&
					!/[. ]$/.test(part) &&
					!/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(part)
			)
	);
}
