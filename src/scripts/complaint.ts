import { addMonths, addReason, fillLetter, isDay, longDate, reminder } from '../lib/complaint';

/** What each gap of the city letter is called on the form. */
const GAPS: Record<string, string> = { 'Nombre y apellidos': 'tu nombre', 'número': 'tu DNI', nacionalidad: 'tu nacionalidad', 'dirección o correo electrónico': 'dónde te contestan' };

/** Writes the letter with its gaps marked. Everything goes in as text, never as HTML. */
function show(pre: HTMLElement, text: string) {
	pre.replaceChildren(...text.split(/(\[[^\]]+\])/).map((part) => {
		if (!/^\[[^\]]+\]$/.test(part)) return part;
		const mark = document.createElement('mark');
		mark.textContent = part;
		return mark;
	}));
}

export function mountComplaint(root: HTMLElement) {
	const find = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector) as T;
	const value = (name: string) => find<HTMLInputElement>(`[name=${name}]`).value.trim();
	const cityPre = find('#letter-ayuntamiento'), ombudsmanPre = find('#letter-defensor');
	const due = find('[data-due]'), gaps = find('.gaps'), remind = find<HTMLButtonElement>('[data-reminder]');
	const today = () => new Date().toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' });

	const update = () => {
		const name = value('name'), day = value('day'), entry = value('entry');
		const signed = { 'Nombre y apellidos': name, 'Lugar y fecha': `Murcia, ${today()}`, Firma: name && `Fdo.: ${name}` };
		const city = { ...signed, 'número': value('dni'), nacionalidad: value('nation'), 'dirección o correo electrónico': value('contact') };
		show(cityPre, fillLetter(addReason(root.dataset['city'] ?? '', value('reason')), city));
		const missing = Object.entries(GAPS).filter(([gap]) => !city[gap as keyof typeof city]).map(([, label]) => label);
		const note = missing.length ? `Falta: ${missing.join(', ')}.` : 'Completo. Ya puedes presentarlo.';
		if (gaps.textContent !== note) gaps.textContent = note;
		gaps.style.color = missing.length ? '' : 'var(--muted)';

		const known = isDay(day);
		show(ombudsmanPre, fillLetter(root.dataset['ombudsman'] ?? '', {
			...signed, fecha: known ? longDate(day) : '', 'número de registro': entry,
			'No he recibido respuesta / La respuesta fue la que adjunto.': 'No he recibido respuesta.',
		}));
		remind.hidden = !known;
		const strong = document.createElement('strong');
		strong.textContent = known ? longDate(addMonths(day, 3)) : 'tres meses';
		due.replaceChildren(...(known ? ['Tienen que contestarte antes de que acabe el ', strong, '.'] : ['Tienen ', strong, ' para contestarte.']));
	};

	for (const form of root.querySelectorAll('form')) {
		form.addEventListener('input', update);
		form.addEventListener('submit', (e) => e.preventDefault());
	}
	remind.addEventListener('click', () => {
		const day = value('day'), entry = value('entry');
		if (!isDay(day)) return;
		// One day after the deadline: that is when there is something to do.
		const after = new Date(Date.parse(`${addMonths(day, 3)}T00:00Z`) + 86_400_000).toISOString().slice(0, 10);
		const file = reminder(after, '¿Ha contestado el Ayuntamiento a mi queja del aire?',
			`Presentada el ${longDate(day)}${entry ? `, registro ${entry}` : ''}.\nSi no han contestado, queja al Defensor del Pueblo: https://aire.wurcia.com/#queja`);
		const link = document.createElement('a');
		link.href = URL.createObjectURL(new Blob([file], { type: 'text/calendar' }));
		link.download = 'plazo-queja-aire.ics';
		link.click();
		setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
	});
	find('[data-print]').addEventListener('click', () => {
		const sheet = document.createElement('pre');
		sheet.id = 'sheet';
		sheet.className = 'rr-block';
		// Room to sign by hand above the printed name.
		sheet.textContent = (cityPre.textContent ?? '').replace(/\n(?=(Fdo\.: .*|\[Firma\])$)/, '\n\n\n\n');
		document.body.append(sheet);
		document.documentElement.classList.add('print-letter');
		addEventListener('afterprint', () => { sheet.remove(); document.documentElement.classList.remove('print-letter'); }, { once: true });
		print();
	});
	update();
}
