import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const BANNED = ['light-dark(', 'prefers-color-scheme', 'data-theme', 'dataset.theme'];
const SRC = new URL('../src/', import.meta.url);

it('keeps the site light: no dark theme code in src', () => {
	const files = readdirSync(SRC, { recursive: true, encoding: 'utf8' })
		.filter((file) => /\.(astro|svelte|ts|css)$/.test(file));
	expect(files).toContain('styles/global.css');
	const found = files.flatMap((file) => {
		const text = readFileSync(new URL(file, SRC), 'utf8');
		return BANNED.filter((word) => text.includes(word)).map((word) => `${file}: ${word}`);
	});
	expect(found).toEqual([]);
});
