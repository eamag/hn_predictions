<script lang="ts">
	// Draw the ridges on a common pixel grid, including the lit sides of each peak.
	type Point = [number, number];
	function ridge(knots: Point[]) {
		let d = 'M' + knots[0].join(' ');
		for (let i = 1; i < knots.length; i++) {
			const [x, y] = knots[i - 1];
			const [end, h] = knots[i];
			const n = Math.max(1, Math.abs(h - y));
			for (let k = 1; k <= n; k++)
				d += 'H' + Math.round(x + ((end - x) * k) / n) + 'V' + Math.round(y + ((h - y) * k) / n);
		}
		return d + 'V52H' + knots[0][0] + 'Z';
	}
	const trees = [
		[21, 52, 5],
		[25, 52, 7],
		[28, 51, 5],
		[32, 50, 8],
		[40, 51, 6],
		[44, 50, 11],
		[48, 49, 6],
		[52, 51, 7],
		[57, 51, 5],
		[139, 47, 9],
		[143, 47, 7],
		[148, 44, 10],
		[151, 43, 6],
		[155, 44, 13],
		[160, 41, 8],
		[166, 40, 10],
		[171, 38, 15],
		[177, 39, 20],
		[181, 40, 13],
		[186, 43, 14],
		[190, 47, 9],
		[194, 49, 7],
		[198, 51, 5]
	];
</script>

<svg viewBox="0 0 206 52" fill="none" shape-rendering="crispEdges" aria-hidden="true">
	<defs>
		<linearGradient id="sun" x2="0" y2="1">
			<stop stop-color="#ff6c21" /><stop offset="1" stop-color="#ffc16e" />
		</linearGradient>
		<path
			id="fir"
			d="M-1 0v-2h-3v-1h1v-2h1v-1h-1v-1h1v-2h1v-2h1v-2h1v2h1v2h1v2h-1v1h1v1h1v2h1v1H1v2z"
		/>
	</defs>
	<path
		fill="url(#sun)"
		d="M85 28v-5h1v-3h1v-2h1v-2h2v-2h2v-1h2v-1h3v-1h9v1h3v1h2v1h2v2h2v2h1v2h1v3h1v5zM85 29h33v3H85zM86 33h31v2H86zM87 37h29v1H87zM90 40h23v1H90z"
	/>
	<g fill="var(--cloud)">
		<path
			d="M17 29h8v-2h4v-2h8v1h3v2h6v2H17zM33 32h19v1H33zM55 20h4v-2h4v-2h6v1h3v2h6v2H55zM47 22h11v1H47zM113 16h9v-2h4v-2h8v2h4v2h5v1h-30zM154 9h6V7h4V5h6v1h3v2h4v2h-23zM180 17h8v1h-8zM75 26h15v1H75z"
		/>
	</g>
	<g fill="var(--birds)">
		<path
			d="M75 9h2v1h2V9h2V8h2v2h-2v1h-2v1h-2v-1h-2zM64 7h2v1h1V7h2v1h-1v1h-3V8h-1zM137 23h2v1h2v-1h2v1h-2v1h-2v-1h-2z"
		/>
	</g>
	<path
		fill="#f9bc8e"
		d={ridge([
			[12, 51],
			[43, 37],
			[49, 39],
			[71, 26],
			[93, 40],
			[113, 34],
			[134, 39],
			[161, 25],
			[198, 51]
		])}
	/>
	<path
		fill="#e99368"
		d={ridge([
			[29, 52],
			[56, 39],
			[77, 33],
			[98, 44],
			[124, 26],
			[131, 29],
			[142, 22],
			[157, 38],
			[198, 51]
		])}
	/>
	<path
		fill="#bc725c"
		d={ridge([
			[40, 52],
			[76, 39],
			[90, 43],
			[118, 34],
			[140, 29],
			[162, 43],
			[192, 52]
		])}
	/>
	<path
		fill="#84626a"
		d={ridge([
			[6, 51],
			[25, 46],
			[35, 40],
			[42, 42],
			[58, 32],
			[67, 39],
			[73, 38],
			[102, 49],
			[134, 34],
			[153, 21],
			[170, 36],
			[191, 48],
			[200, 52]
		])}
	/>
	<path
		fill="#f9b485"
		d={ridge([
			[112, 49],
			[126, 40],
			[136, 34],
			[153, 21],
			[148, 28],
			[148, 29],
			[143, 32],
			[141, 36],
			[136, 38],
			[136, 40],
			[130, 43]
		])}
	/>
	<path
		fill="#554c59"
		d={ridge([
			[15, 52],
			[46, 44],
			[55, 40],
			[58, 32],
			[64, 37],
			[70, 42],
			[89, 48],
			[100, 49],
			[115, 45],
			[135, 43],
			[147, 32],
			[157, 37],
			[168, 31],
			[181, 41],
			[202, 51]
		])}
	/>
	<path
		fill="#373744"
		d={ridge([
			[72, 52],
			[99, 50],
			[119, 46],
			[132, 45],
			[155, 40],
			[169, 35],
			[181, 38],
			[194, 48],
			[205, 52]
		])}
	/>
	<path
		fill="#252933"
		d={ridge([
			[0, 52],
			[27, 49],
			[42, 47],
			[53, 49],
			[81, 51],
			[122, 51],
			[142, 46],
			[157, 42],
			[168, 37],
			[180, 36],
			[191, 45],
			[205, 52]
		])}
	/>
	<g fill="#252933">
		{#each trees as [x, y, h]}<use
				href="#fir"
				transform={'translate(' + x + ' ' + y + ') scale(' + h / 13 + ')'}
			/>{/each}
		<path d="M40 52v-4h14v4h-1v-3h-9v3z" />
	</g>
</svg>

<style>
	svg {
		--cloud: #f7d2b4;
		--birds: #4b4951;
		width: 100%;
		height: auto;
		display: block;
	}
	:global([data-theme='dark']) svg {
		--cloud: #735652;
		--birds: #efcdb0;
	}
</style>
