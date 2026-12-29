import data from '../data/air.json';

/** The data behind the site. The daily job reads it back to notice when a year loses days. */
export const GET = () => new Response(JSON.stringify(data), { headers: { 'content-type': 'application/json' } });
