<script lang="ts">
	import { bold, shortDate } from '../lib/format';
	import { buildTimeline } from '../lib/timeline';

	// A plain list on purpose: aurora-ui's EventStrip cuts each text to one line,
	// holds no links and announces in English. Needs no client directive.
	let { today }: { today: string } = $props();
	const events = $derived(buildTimeline(today));
</script>

<ol>
	{#each events as e (e.date)}
		<li class={{ late: e.date === '2023-01-01' || e.date === today }}>
			<time datetime={e.date}>{e.date === today ? `Hoy, ${shortDate(e.date)}` : shortDate(e.date)}</time>
			<div>
				<h3>{e.title}</h3>
				<!-- Our own text, escaped by bold(). -->
				<p>{@html bold(e.body)}</p>
				<a href={e.href}>{e.source}</a>
			</div>
		</li>
	{/each}
</ol>

<style>
	ol { margin: 28px 0 0; padding: 0; list-style: none; border-top: 1px solid var(--line); }
	li { display: grid; grid-template-columns: 170px 1fr; gap: 4px 36px; padding: 22px 0 10px; border-bottom: 1px solid var(--line); }
	time { font-weight: 600; font-variant-numeric: tabular-nums; }
	.late time { color: var(--red); }
	h3 { font-size: 22px; }
	p { max-width: 620px; margin-top: 6px; text-wrap: pretty; }
	a { display: inline-flex; align-items: center; min-height: 44px; color: var(--muted); font-size: 13px; }
	a:hover { color: var(--red); }
	@media (width <= 760px) { li { grid-template-columns: 1fr; } }
</style>
