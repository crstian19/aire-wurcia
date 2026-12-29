# aire-wurcia

Prototype of `aire.wurcia.com`: measured air quality in Murcia against the WHO guideline and the EU limits for 2030.

- `just data`: download EEA station data (gaps filled from the regional network site) and CAMS dust, and rebuild `src/data/air.json`
- `just cities`: compare Murcia with the Spanish cities of 300,000 to 750,000 people, last validated year, and rebuild `src/data/cities.json` (once a year: change `YEAR` and the populations)
- `just health`: exploratory PM10 / daily deaths model (needs `just data` first)
- `just dev`, `just check`

After cloning: `bun install`, `bun run font`, `lefthook install`.

Every rule (daily mean, exceedance, dust, levels) lives in `src/lib/air.ts` and is covered by `tests/`.
Legal facts are curated by hand in `src/lib/norms.ts`: re-check them and bump `CHECKED` before publishing. Complaint templates are in `src/lib/letters.ts`; `/skill.md` serves them as an agent skill (`src/lib/skill.ts`).
Pages are `noindex` until launch.

## Font

Headings use Cabinet Grotesk (ITF Free Font License 2.0). The licence allows self-hosting but not redistribution, so the file is gitignored: run `bun run font` once before the first build.

## Lungs

`public/lungs.bin` comes from BodyParts3D, © The Database Center for Life Science, CC BY 4.0. `scripts/lungs-dust.py` explains how to rebuild it.
