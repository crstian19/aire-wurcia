import type { APIRoute } from 'astro';
import { buildSkill } from '../lib/skill';

export const GET: APIRoute = ({ site }) =>
	new Response(buildSkill((site?.href ?? '').replace(/\/$/, '')), { headers: { 'content-type': 'text/markdown; charset=utf-8' } });
