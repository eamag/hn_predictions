<script lang="ts">
	let { value }: { value: number } = $props();
</script>

<span class="marks" aria-hidden="true">
	{#each [1, 2, 3, 4, 5] as i}<i class={{ lit: i <= value }}></i>{/each}
</span>
<span class="sr">{value} out of 5</span>

<style>
	.marks {
		display: inline-flex;
		gap: 3px;
	}
	i {
		height: 12px;
		width: 5px;
		background: var(--line);
		border-radius: 1.5px;
	}
	.lit {
		background: var(--orange);
	}
</style>
