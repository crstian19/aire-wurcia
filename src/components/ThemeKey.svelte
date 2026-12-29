<script lang="ts">
	import { DaylightKey } from '@crstian/aurora-ui';
	import { onMount } from 'svelte';
	import { startTheme, themeLabel, type Theme } from '../lib/theme';

	const KEY = 'theme';
	const system = matchMedia('(prefers-color-scheme: dark)');
	// DaylightKey starts dark when the page has no theme yet, so it gets the real one from here.
	let theme = $state<Theme>(startTheme(document.documentElement.dataset.theme, system.matches));
	let el: HTMLElement;

	// Its accessible name is fixed in English in aurora-ui 0.1.0.
	$effect(() => { el.querySelector('button')?.setAttribute('aria-label', themeLabel(theme)); });

	onMount(() => {
		const follow = () => {
			let saved: string | null = null;
			try { saved = localStorage.getItem(KEY); } catch { /* blocked storage */ }
			if (!saved) theme = startTheme(null, system.matches);
		};
		system.addEventListener('change', follow);
		return () => system.removeEventListener('change', follow);
	});
</script>

<span bind:this={el}><DaylightKey bind:theme variant="wipe" storageKey={KEY} /></span>

<style>
	span {
		display: inline-flex;
		--aurora-surface: var(--paper);
		--aurora-edge: var(--line);
		--aurora-fill: var(--pressed);
		--aurora-ink: var(--ink);
		--aurora-accent: var(--red);
	}
	/* No fade: the wipe reaches the key before its background has changed, and it flashes. */
	span :global(.key) { box-shadow: inset 0 0 0 1px var(--line); transition: none; }
</style>
