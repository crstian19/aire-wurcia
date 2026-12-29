import { expect, it } from 'vitest';
import { fitStage, HALF_HEIGHT, HALF_WIDTH, NARROW, type StageBox } from '../src/lib/stage';

const box = (width: number, height: number, textBottom: number, noteTop: number, textRight = width): StageBox => ({ width, height, textBottom, noteTop, textRight });
/** Height of the year calendar: seven rows of 53 weeks. */
const calHeight = (calWidth: number) => (calWidth / 53) * 7;

it.each([
	['landscape phone 667x375', box(619, 375, 124, 320)],
	['small phone 320x640', box(272, 640, 150, 524)],
	['tall phone 390x844', box(342, 844, 140, 744)],
	['very short stage', box(520, 320, 120, 265)],
])('keeps calendar and lungs between the texts: %s', (_, stage) => {
	const fit = fitStage(stage);
	expect(fit.calTop).toBeGreaterThan(stage.textBottom);
	expect(fit.calTop + calHeight(fit.calWidth)).toBeLessThan(stage.noteTop);
	expect(fit.lungY - HALF_HEIGHT * fit.lungK).toBeGreaterThan(stage.textBottom);
	expect(fit.lungY + HALF_HEIGHT * fit.lungK).toBeLessThan(stage.noteTop);
	expect(fit.lungK).toBeGreaterThan(0.3);
});

it('leaves a tall phone as it was designed', () => {
	const fit = fitStage(box(342, 844, 134, 744));
	expect(fit.calTop).toBe(150);
	expect(fit.lungY).toBeCloseTo(844 * 0.6);
	expect(fit.lungK).toBeCloseTo(342 / 268);
});

it('leaves a large desktop as it was designed', () => {
	const fit = fitStage(box(1000, 900, 390, 720, 320));
	expect(fit).toMatchObject({ lungX: 670, calTop: 45, calWidth: 600, calLeft: 370 });
});

it('keeps everything right of the text column on any wide stage', () => {
	for (let width = NARROW + 1; width < 1600; width += 37) {
		for (let height = 300; height < 1100; height += 53) {
			const fit = fitStage(box(width, height, height * 0.6, height * 0.7, 320));
			expect(fit.calLeft).toBeGreaterThanOrEqual(344);
			expect(fit.calLeft + fit.calWidth).toBeLessThanOrEqual(width + 0.001);
			expect(fit.lungX - HALF_WIDTH * fit.lungK).toBeGreaterThanOrEqual(344 - 0.001);
			expect(fit.lungX + HALF_WIDTH * fit.lungK).toBeLessThanOrEqual(width + 0.001);
		}
	}
});
