export function dropdownChoices(items: readonly string[]) {
	const choices: { label: string; index: number }[] = [];
	for (let index = 0; index < items.length; index++) {
		if (items[index].trim()) choices.push({ label: items[index], index });
	}
	return choices;
}
