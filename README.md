# aire.wurcia

A website about the air people breathe in Murcia, Spain. It counts the days above the WHO guideline, lists the rules the city and the region have missed, and helps residents file a formal complaint.

![Home page: 117 days of unhealthy air in 2026, one dot per day](.github/home.webp)

In 2025 the San Basilio station measured more than 15 µg/m³ of fine particles (PM2.5), the WHO daily guideline, on 137 of 363 days. The WHO accepts 3 or 4 days a year.

The site is in Spanish. It is at [aire.wurcia.com](https://aire.wurcia.com).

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
| `bun run data` | Rebuilds `src/data/air.json`. About 15 seconds with an empty cache | Every day, by the workflow below |
| `bun run cities` | Rebuilds `src/data/cities.json`, Murcia against other Spanish cities of 300,000 to 750,000 people | Once a year: change `YEAR` and the populations |
| `uv run scripts/health.py` | Compares daily deaths with PM10. Exploratory, and not shown on the home page | Never needed for the site |

The measurements come from three places:

- **European Environment Agency**: hourly station data, verified and provisional.
- **Region of Murcia monitoring network**: fills the days the EEA lacks.
- **Copernicus CAMS, through Open-Meteo**: modelled Saharan dust, and the model we compare with the stations.

## The daily update

`.github/workflows/update.yml` runs at 05:17, 09:43 and 15:43 UTC, on every push to `main`, on pull requests, and by hand. It fetches the data, runs the checks and builds the site on GitHub's runners, which are free for public repositories. GitHub can delay or drop a scheduled run, so there are three a day and the next one catches up. The regional site does not answer some of those machines, so a failed download is tried once more from another one. Pull requests use the data in the repository, never publish and get no secrets.

GitHub turns off the schedule of a public repository after 60 days without activity. The `keep-alive` job enables the workflow again every day to restart that count.

`bun run data` refuses to replace the data when the last measurement is more than 48 hours old, the reference station is silent, a yearly mean is missing, or a year has lost more than 5 days at any station. It compares with the copy in the repository and with the one published at `/air.json`. Then the job fails, the published site stays as it was, and a message goes to Telegram. If the loss is a real correction, run the workflow by hand with `accept_data`.

## Publishing

Cloudflare Pages is connected to this repository and builds it with `bun run pages`: every push to `main` goes to production and other branches get a preview address.

The daily job leaves the measurements in the `data` branch, asks Cloudflare for a build through a deploy hook, and waits until the site shows them. It needs the secret `CLOUDFLARE_DEPLOY_HOOK` and the variable `PUBLISH` set to `true`. That hook can only start a build, so no Cloudflare token is stored here. `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` are optional: without them the message stays in the log.

The copy in `main` only has to be recent enough to work on the site.

## How we count

- A day needs at least 18 valid hours. Days without them show as "no data" and are not counted as clean.
- The unfinished day is left out.
- A year starts counting on 1 January. The reader can go back to earlier years, down to 2025.
- Yearly limits need 300 measured days. Until the new year has them, they use the last whole one.
- Verified data replaces provisional data. The current year is provisional and its numbers can change.
- Means are compared with the WHO guideline unrounded. For legal limits they are rounded first, as the limits are.
- Saharan dust days are our estimate from the model, not the official discount.
- The 3D lungs are an illustration. Each day adds dust in proportion to what was measured. They do not show how much stays in a lung.

The rules are in `src/lib/air.ts`, with tests. The site explains them in Spanish at `/metodo/`.

## The 3D lungs on slow devices

`src/lib/quality.ts` picks 60,000, 30,000 or 15,000 grains from what the browser says about the device. Phones start at 30,000. If the frames stay slow, it steps down, and in the end it leaves the lungs still. Every level keeps the dust in proportion to the measurements. With data saver on, the 3D file is not downloaded.

## Edit the legal content

Nobody updates this part automatically, and a wrong claim here does the most harm. The daily job sends a reminder for every 30 days without a review.

- `src/lib/norms.ts` and `src/lib/timeline.ts`: rules, deadlines and what has happened. Check them against the official source and then change `CHECKED`.
- `src/lib/letters.ts`: the complaint letters. The page and the agent skill share them.
- `src/lib/filing.ts`: links and phone numbers for filing.
- `src/lib/skill.ts`: the skill served at `/skill.md`, which lets an AI assistant prepare a complaint. It never signs or sends.

If the city changes its online form, update the steps in both `src/components/Complaint.astro` and `src/lib/skill.ts`.

The complaint form runs in the browser. It sends nothing and stores nothing. Keep it that way.

## Analytics

Visits are counted with a self-hosted [Umami](https://umami.is), only on `aire.wurcia.com`. The complaint form and its letters carry the `rr-block` class, so they never reach a session replay.

## Still to check

- A lawyer has not reviewed the letters.
- Nobody has tested the filing steps with a real login.
- It has only been tested in desktop builds of the browser engines, some at phone sizes. Real phones and screen readers are missing.

## Licences

The code is under the [MIT licence](LICENSE). It does not cover the files below, which keep their own:

- **Cabinet Grotesk** (ITF Free Font License 2.0) can be self-hosted but not redistributed. Do not commit the font file, subset it or convert it.
- **Lungs**: `public/lungs.bin` is derived from [BodyParts3D](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html), © The Database Center for Life Science, CC BY 4.0. We added the fine branches. The credit on the page is required. `scripts/lungs-dust.py` explains how to rebuild it.
