/** Where the scroll scene puts the calendar and the lungs so that neither the dust nor the dots cross the text. */

/** Stages up to this width stack the text above and below the drawing. Lungs.astro switches at the same width. */
export const NARROW = 720;
/** Half the width and height of the lungs in scene units, with room for the turn and the perspective. */
export const HALF_WIDTH = 140;
export const HALF_HEIGHT = 150;

export interface StageBox {
	width: number;
	height: number;
	/** Where the heading and counter end, where the note starts, and how far right both reach. */
	textBottom: number;
	noteTop: number;
	textRight: number;
}

export interface Fit {
	lungX: number;
	lungY: number;
	lungK: number;
	calLeft: number;
	calTop: number;
	calWidth: number;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export function fitStage({ width: w, height: h, textBottom, noteTop, textRight }: StageBox): Fit {
	if (w > NARROW) {
		// The text is a column on the left.
		const edge = textRight + 24;
		const lungK = Math.max(0, Math.min((h * 0.74) / 290, (w * 0.62) / 270, (w - edge) / (2 * HALF_WIDTH)));
		const lungX = clamp(w * 0.67, edge + HALF_WIDTH * lungK, w - HALF_WIDTH * lungK);
		const calWidth = Math.min(w * 0.6, 620, w - edge);
		return { lungX, lungY: h * 0.6, lungK, calLeft: clamp(lungX - calWidth / 2, edge, w - calWidth), calTop: h * 0.05, calWidth };
	}
	// The text is above and below. The gap leaves room for the grains that stray while they fall.
	const top = textBottom + 16, bottom = noteTop - 8;
	const lungK = Math.max(0, Math.min(w / 268, (h * 0.55) / 290, (bottom - top) / (2 * HALF_HEIGHT)));
	const lungY = clamp(h * 0.6, top + HALF_HEIGHT * lungK, bottom - HALF_HEIGHT * lungK);
	return { lungX: w / 2, lungY, lungK, calLeft: 0, calTop: Math.max(top, Math.min(150, h * 0.2)), calWidth: w };
}
