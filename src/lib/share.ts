/** Plain links: no script or pixel from the networks, so nobody is tracked before they press one. */
export interface ShareLink { id: 'x' | 'facebook' | 'whatsapp' | 'telegram'; label: string; href: string }

export function shareLinks(url: string, text: string): ShareLink[] {
	const link = (base: string, params: Record<string, string>) => `${base}?${new URLSearchParams(params).toString().replaceAll('+', '%20')}`;
	return [
		{ id: 'x', label: 'X (Twitter)', href: link('https://x.com/intent/post', { text, url }) },
		{ id: 'facebook', label: 'Facebook', href: link('https://www.facebook.com/sharer/sharer.php', { u: url }) },
		{ id: 'whatsapp', label: 'WhatsApp', href: link('https://wa.me/', { text: `${text} ${url}` }) },
		{ id: 'telegram', label: 'Telegram', href: link('https://t.me/share/url', { url, text }) },
	];
}

export const shareText = (year: number, days: number) => `La estación de San Basilio, en Murcia, midió ${days} días de aire insalubre en ${year}. La OMS admite 3 o 4 al año.`;
