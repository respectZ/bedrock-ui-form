export function fieldByLabel(scope: ParentNode | null, label: string) {
	if (!scope) return undefined;
	for (const field of scope.querySelectorAll<HTMLElement>('input, textarea, select, button')) {
		if (field.getAttribute('aria-label') === label) return field;
		const labels = field.getAttribute('aria-labelledby')?.split(' ');
		if (labels?.some((id) => document.getElementById(id)?.textContent?.trim() === label))
			return field;
	}
	return undefined;
}
