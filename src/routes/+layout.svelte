<script lang="ts">
	import '../app.css';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import { Moon, Sun } from '@lucide/svelte';
	let { children } = $props();
	let dark = $state(false);
	onMount(() => {
		dark = document.documentElement.dataset.theme === 'dark';
	});
	function toggle() {
		dark = !dark;
		document.documentElement.dataset.theme = dark ? 'dark' : 'light';
		try {
			localStorage.setItem('theme', document.documentElement.dataset.theme);
		} catch {
			/* session only */
		}
	}
	const links = [
		['/', 'Explorer'],
		['/leaderboard', 'Leaderboard'],
		['/methodology', 'Methodology']
	];
</script>

<a class="skip" href="#content">Skip to content</a>
<header class="mast">
	<div class="wrap bar">
		<a href="/" class="brand">
			<img src="/favicon.svg" width="32" height="32" alt="" />HN Predictions
		</a>
		<nav aria-label="Main">
			{#each links as [href, name]}
				<a
					{href}
					aria-current={(page.url.pathname === '/table' ? '/' : page.url.pathname) === href
						? 'page'
						: undefined}
				>
					{name}
				</a>
			{/each}
		</nav>
		<div class="tools">
			<a
				class="icon"
				href="https://github.com/eamag/hn_predictions"
				target="_blank"
				rel="noreferrer"
				aria-label="GitHub repository"
				title="View source on GitHub"
			>
				<svg width="19" height="19" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
					<path
						d="M12 .8a11.5 11.5 0 0 0-3.64 22.4c.58.1.79-.25.79-.56v-2.2c-3.2.7-3.87-1.35-3.87-1.35-.52-1.32-1.28-1.67-1.28-1.67-1.04-.71.08-.7.08-.7 1.16.09 1.77 1.2 1.77 1.2 1.02 1.75 2.69 1.24 3.34.95.1-.74.4-1.24.73-1.53-2.55-.29-5.23-1.28-5.23-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.5 3.16-1.18 3.16-1.18.64 1.59.24 2.76.12 3.05a4.49 4.49 0 0 1 1.18 3.09c0 4.42-2.69 5.39-5.25 5.68.42.36.78 1.05.78 2.13v3.18c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .8Z"
					/>
				</svg>
			</a>
			<span></span><button
				class="icon"
				onclick={toggle}
				aria-label={dark ? 'Use light theme' : 'Use dark theme'}
				title="Change theme"
			>
				{#if dark}<Sun size={19} />{:else}<Moon size={19} />{/if}
			</button>
		</div>
	</div>
</header>
<main id="content" class="wrap">{@render children()}</main>
<footer class="wrap">
	<span>An independent project by <a href="https://eamag.me">eamag</a></span>
</footer>

<style>
	.mast {
		background: var(--panel);
		border-bottom: 1px solid var(--line);
	}
	.bar,
	nav,
	.brand,
	.tools,
	footer,
	footer a {
		display: flex;
		align-items: center;
	}
	.bar {
		height: 68px;
		gap: 54px;
	}
	.brand {
		gap: 11px;
		font-weight: 730;
		font-size: 19px;
		letter-spacing: -0.85px;
		white-space: nowrap;
	}
	nav {
		gap: 30px;
		height: 100%;
	}
	nav a {
		display: flex;
		align-items: center;
		font-size: 14px;
		font-weight: 525;
		height: 100%;
		position: relative;
		color: var(--muted);
		letter-spacing: -0.25px;
	}
	nav a[aria-current],
	nav a:hover {
		color: var(--ink);
	}
	nav a[aria-current]::after {
		content: '';
		height: 2px;
		background: var(--orange);
		position: absolute;
		bottom: -1px;
		left: 0;
		right: 0;
	}
	.tools {
		margin-left: auto;
		gap: 10px;
	}
	.tools span {
		height: 18px;
		width: 1px;
		background: var(--line);
	}
	footer {
		margin-top: 42px;
		justify-content: space-between;
		padding-block: 22px 30px;
		border-top: 1px solid var(--line);
		color: var(--muted);
		font-size: 13px;
		gap: 12px;
	}
	footer a {
		display: inline-flex;
		gap: 3px;
		color: var(--ink);
		font-weight: 530;
	}
	footer a:hover {
		color: var(--accent);
	}
	.skip {
		position: fixed;
		top: -100px;
		background: var(--panel);
		z-index: 5;
		padding: 10px;
	}
	.skip:focus {
		top: 0;
	}
	@media (max-width: 730px) {
		.bar {
			flex-wrap: wrap;
			height: auto;
			gap: 0;
		}
		.brand,
		.tools {
			height: 60px;
		}
		.brand {
			font-size: 18px;
		}
		.brand img {
			width: 29px;
			height: 29px;
		}
		nav {
			order: 3;
			width: 100%;
			height: 40px;
			gap: 22px;
		}
		nav a {
			font-size: 13px;
		}
		.tools {
			gap: 6px;
		}
		footer {
			font-size: 12px;
			flex-wrap: wrap;
		}
	}
</style>
