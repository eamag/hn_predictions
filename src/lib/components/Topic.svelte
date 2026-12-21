<script lang="ts">
	import {
		BrainCircuit,
		Landmark,
		ChartNoAxesCombined,
		CodeXml,
		Globe2,
		Microscope,
		Rocket,
		Users,
		BriefcaseBusiness,
		Leaf,
		HeartPulse,
		Car,
		Zap,
		Clapperboard,
		Trophy,
		Shapes
	} from '@lucide/svelte';
	let { name }: { name: string } = $props();
	const icons: Record<string, typeof Leaf> = {
		AI: BrainCircuit,
		Politics: Landmark,
		Technology: CodeXml,
		Markets: ChartNoAxesCombined,
		Economy: Globe2,
		Science: Microscope,
		Space: Rocket,
		Society: Users,
		Business: BriefcaseBusiness,
		Environment: Leaf,
		Health: HeartPulse,
		Transport: Car,
		Energy: Zap,
		Culture: Clapperboard,
		Sports: Trophy
	};
	const Icon = $derived(icons[name] ?? Shapes);
</script>

<span><Icon size={16} strokeWidth={1.7} />{name}</span>

<style>
	span {
		display: inline-flex;
		align-items: center;
		gap: 8px;
	}
	span :global(svg) {
		color: var(--muted);
	}
</style>
