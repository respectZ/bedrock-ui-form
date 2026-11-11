type Asset = { source: string; blob?: Blob; owned: boolean };

export class ProjectAssets {
	private readonly assets = new Map<string, Asset>();

	add(blob: Blob, id: string = crypto.randomUUID()): string {
		if (this.assets.has(id)) throw new Error(`Duplicate asset: ${id}`);
		this.assets.set(id, { blob, source: URL.createObjectURL(blob), owned: true });
		return id;
	}

	addSource(id: string, source: string) {
		if (this.assets.has(id)) throw new Error(`Duplicate asset: ${id}`);
		this.assets.set(id, { source, owned: false });
	}

	url(id: string): string {
		return this.assets.get(id)?.source ?? '';
	}

	async blob(id: string): Promise<Blob> {
		const asset = this.assets.get(id);
		if (!asset) throw new Error(`Missing image asset: ${id}`);
		if (!asset.blob) {
			const response = await fetch(asset.source);
			if (!response.ok) throw new Error(`Could not read image asset: ${id}`);
			asset.blob = await response.blob();
		}
		return asset.blob;
	}

	retain(ids: Iterable<string>) {
		const retained = new Set(ids);
		for (const [id, asset] of this.assets) {
			if (retained.has(id)) continue;
			if (asset.owned) URL.revokeObjectURL(asset.source);
			this.assets.delete(id);
		}
	}

	dispose() {
		for (const asset of this.assets.values()) {
			if (asset.owned) URL.revokeObjectURL(asset.source);
		}
		this.assets.clear();
	}
}
