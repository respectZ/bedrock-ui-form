export type ProjectIssue = {
	id: string;
	severity: 'error' | 'warning';
	message: string;
	pageId?: string;
	elementId?: number;
	textureId?: string;
	button?: 'button1' | 'button2' | 'submit';
	blocksPreview?: boolean;
	field?: string;
};
