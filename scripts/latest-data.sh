#!/bin/sh
# Takes the data the daily job left in the `data` branch. Cloudflare runs this before each build.
# If the branch cannot be read the build fails, and the site stays as it was.
set -eu
repo=https://github.com/crstian19/aire-wurcia.git
found=$(git ls-remote --heads "$repo" data)
if [ -z "$found" ]; then
	echo "There is no data branch yet: using the data in the repository"
	exit 0
fi
git fetch --quiet --depth 1 "$repo" data
git show FETCH_HEAD:air.json > src/data/air.json.tmp
mv src/data/air.json.tmp src/data/air.json
echo "Using the data of $(git log -1 --format=%cI FETCH_HEAD)"
