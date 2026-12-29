# aire.wurcia

A website about the air people breathe in Murcia, Spain. It counts the days above the WHO guideline, lists the rules the city and the region have missed, and helps residents file a formal complaint.

![Home page: 115 days of unhealthy air in 2026, one dot per day](.github/home.webp)

In 2025 the San Basilio station measured more than 15 µg/m³ of fine particles (PM2.5), the WHO daily guideline, on 137 of 363 days. The WHO accepts 3 or 4 days a year.

The site is in Spanish. It is not online yet: the pages are `noindex`, and the address will be `aire.wurcia.com`.

## Run it

You need [Bun](https://bun.sh), `curl` and `unzip`. The data is in the repository, so there is nothing to download except the heading font.

```bash
bun install
bun run font      # downloads Cabinet Grotesk, see Licences
lefthook install  # only to commit: needs lefthook and gitleaks
bun run dev
```

Before a pull request, run `bun run check`, `bun run test` and `bun run build`.

## Update the data

| Command | What it does | When |
|---|---|---|
| `bun run data` | Rebuilds `src/data/air.json`. About 15 seconds with an empty cache | By hand for now |
| `bun run cities` | Rebuilds `src/data/cities.json`, Murcia against other Spanish cities of 300,000 to 750,000 people | Once a year: change `YEAR` and the populations |
| `uv run scripts/health.py` | Compares daily deaths with PM10. Exploratory, and not shown on the home page | Never needed for the site |

The measurements come from three places:

- **European Environment Agency**: hourly station data, verified and provisional.
- **Region of Murcia monitoring network**: fills the days the EEA lacks.
- **Copernicus CAMS, through Open-Meteo**: modelled Saharan dust, and the model we compare with the stations.

## How we count

- A day needs at least 18 valid hours. Days without them show as "no data" and are not counted as clean.
- The unfinished day is left out.
- Verified data replaces provisional data. The current year is provisional and its numbers can change.
- Means are compared with the WHO guideline unrounded. For legal limits they are rounded first, as the limits are.
- Saharan dust days are our estimate from the model, not the official discount.
- The 3D lungs are an illustration. Each day adds dust in proportion to what was measured. They do not show how much stays in a lung.

The rules are in `src/lib/air.ts`, with tests. The site explains them in Spanish at `/metodo/`.

## Edit the legal content

Nobody updates this part automatically, and a wrong claim here does the most harm.

- `src/lib/norms.ts` and `src/lib/timeline.ts`: rules, deadlines and what has happened. Check them against the official source and then change `CHECKED`.
- `src/lib/letters.ts`: the complaint letters. The page and the agent skill share them.
- `src/lib/filing.ts`: links and phone numbers for filing.
- `src/lib/skill.ts`: the skill served at `/skill.md`, which lets an AI assistant prepare a complaint. It never signs or sends.

If the city changes its online form, update the steps in both `src/components/Complaint.astro` and `src/lib/skill.ts`.

The complaint form runs in the browser. It sends nothing and stores nothing. Keep it that way.

## Before launch

- The build fails on 1 January, because the new year has no measured days yet.
- The data does not update by itself.
- A lawyer has not reviewed the letters.
- Nobody has tested the filing steps with a real login.
- It has only been tested in Chromium. Real phones, Safari, Firefox and screen readers are missing.

## Licences

The code has no licence yet, so all rights are reserved.

- **Cabinet Grotesk** (ITF Free Font License 2.0) can be self-hosted but not redistributed. Do not commit the font file, subset it or convert it.
- **Lungs**: `public/lungs.bin` is derived from [BodyParts3D](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html), © The Database Center for Life Science, CC BY 4.0. We added the fine branches. The credit on the page is required. `scripts/lungs-dust.py` explains how to rebuild it.
