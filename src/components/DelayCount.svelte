<script lang="ts">
	import { NumberTicker } from '@crstian/aurora-ui';
	import { onMount, untrack } from 'svelte';

	// The server already renders the real number; the roll is only an extra.
	let { days }: { days: number } = $props();
	let value = $state(untrack(() => days));
	let el: HTMLElement;

	onMount(() => {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		if (el.getBoundingClientRect().top < innerHeight) return; // already on screen: no flash
		value = 10 ** (String(days).length - 1); // same digits, so nothing moves around it
		const io = new IntersectionObserver(([entry]) => {
			if (!entry?.isIntersecting) return;
			value = days;
			io.disconnect();
		}, { threshold: 0.6 });
		io.observe(el);
		return () => io.disconnect();
	});
</script>

<span bind:this={el}><NumberTicker {value} locale="es" format={{ useGrouping: false }} /></span>
