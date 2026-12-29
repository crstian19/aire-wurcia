dev:
    bun run dev
data:
    bun run data

cities:
    bun run cities
health:
    uv run scripts/health.py
check:
    bun run check
    bun run test
    bun run build
font:
    ./scripts/fetch-font.sh
