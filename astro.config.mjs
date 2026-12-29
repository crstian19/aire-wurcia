import svelte from '@astrojs/svelte';
import { defineConfig } from 'astro/config';

export default defineConfig({ site: 'https://aire.wurcia.com', devToolbar: { enabled: false }, integrations: [svelte()] });
