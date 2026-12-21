<script lang="ts">
	let { name, size = 16 }: { name: string; size?: number } = $props();
	const colors = [
		'#177b6d',
		'#d65c2c',
		'#8655be',
		'#3b74c6',
		'#bf5788',
		'#65872c',
		'#44889c',
		'#ac7431',
		'#4e57bf'
	];
	function pattern(value: string) {
		let n = 2166136261;
		for (const ch of value) n = Math.imul(n ^ ch.charCodeAt(0), 16777619);
		const pixels = [];
		for (let i = 0; i < 15; i++) {
			if ((n >>> (i + 4)) & 1) {
				const x = i % 3,
					y = Math.floor(i / 3);
				pixels.push('M' + x + ' ' + y + 'h1v1h-1z');
				if (x !== 2) pixels.push('M' + (4 - x) + ' ' + y + 'h1v1h-1z');
			}
		}
		return { path: pixels.join(''), color: colors[(n >>> 0) % colors.length] };
	}
	const avatar = $derived(pattern(name));
</script>

<svg
	width={size}
	height={size}
	viewBox="-.5 -.5 6 6"
	aria-hidden="true"
	style:color={avatar.color}
	fill="currentColor"
>
	<rect x="-.5" y="-.5" width="6" height="6" rx=".9" fill-opacity=".13" />
	<path d={avatar.path} shape-rendering="crispEdges" />
</svg>
