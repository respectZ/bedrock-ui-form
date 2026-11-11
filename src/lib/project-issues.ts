export type ProjectIssue = {
	id: string;
	severity: 'error' | 'warning';
	message: string;
	pageId?: string;
	elementId?: number;
	field?: string;
};
