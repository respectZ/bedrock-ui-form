<script lang="ts">
	const SECTION_SIGN = '§';
	const CHARACTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
	const INTERVAL = 50;
	const colors: Record<string, string> = {
		'0': '#000000',
		'1': '#0000aa',
		'2': '#00aa00',
		'3': '#00aaaa',
		'4': '#aa0000',
		'5': '#aa00aa',
		'6': '#ffaa00',
		'7': '#aaaaaa',
		'8': '#555555',
		'9': '#5555ff',
		a: '#55ff55',
		b: '#55ffff',
		c: '#ff5555',
		d: '#ff55ff',
		e: '#ffff55',
		f: '#ffffff',
		g: '#ddd605',
		h: '#e3d4d1',
		i: '#cecaca',
		j: '#443a3b',
		m: '#971607',
		n: '#b4684d',
		p: '#deb12d',
		q: '#47a036',
		s: '#2cbaa8',
		t: '#21497b',
		u: '#9a5cc6',
		v: '#eb7114',
		w: '#8bb3ff'
	};
	const Modifier = {
		bold: 1,
		italic: 2,
		obfuscated: 4
	};
	const styles: Record<string, number> = {
		k: Modifier.obfuscated,
		l: Modifier.bold,
		o: Modifier.italic,
		r: 0
	};
	type Segment = {
		text: string;
		color: string;
		bold: boolean;
		italic: boolean;
		obfuscated: boolean;
	};

	type Props = {
		text?: string;
		class?: string;
	};
	let { text = '', class: className = '' }: Props = $props();

	function parse(value: string) {
		const segments: Segment[] = [];
		let color = 'inherit';
		let modifier = 0;
		let buffer = '';
		let plain = '';
		const flush = () => {
			if (!buffer) {
				return;
			}
			segments.push({
				text: buffer,
				color,
				bold: (modifier & Modifier.bold) !== 0,
				italic: (modifier & Modifier.italic) !== 0,
				obfuscated: (modifier & Modifier.obfuscated) !== 0
			});
			plain += buffer;
			buffer = '';
		};
		for (let i = 0; i < value.length; i++) {
			const code = value[i] === SECTION_SIGN ? value[i + 1]?.toLowerCase() : undefined;
			if (code && (code in colors || code in styles)) {
				flush();
				if (code in colors) {
					color = colors[code];
				} else if (code in styles) {
					const style = styles[code];
					if (style) {
						modifier |= style;
					} else {
						modifier = 0;
						color = 'inherit';
					}
				}
				i++;
			} else {
				buffer += value[i];
			}
		}
		flush();
		return { segments, plain };
	}
	function obscure(value: string, frame: number) {
		let seed = frame >>> 0;
		return Array.from(value, (char) => {
			if (/\s/.test(char)) {
				return char;
			}
			seed = (Math.imul(seed, 48271) + 0x7fffffff) % 0x7fffffff;
			return CHARACTERS[seed % CHARACTERS.length];
		}).join('');
	}

	let frame = $state(0);
	let parsed = $derived(parse(text));
	let displayed = $derived(
		parsed.segments.map((segment, i) => ({
			...segment,
			text: segment.obfuscated ? obscure(segment.text, frame + i * 0xab1ae8) : segment.text
		}))
	);
	$effect(() => {
		if (!parsed.segments.some((segment) => segment.obfuscated)) {
			return;
		}
		const timer = setInterval(() => {
			frame++;
		}, INTERVAL);
		return () => clearInterval(timer);
	});
</script>

<div class={className}>
	{#each displayed as segment, i (i)}
		<span
			style:color={segment.color}
			style:font-weight={segment.bold ? 'bold' : 'inherit'}
			style:font-style={segment.italic ? 'italic' : 'inherit'}>{segment.text}</span
		>
	{/each}
</div>
