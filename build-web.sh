#!/bin/bash
# Rebuild the bundled web app (web-src/www/app.js) from web-src/app.tsx and copy it
# into the Android project (project/assets/www/app.js).
# Requires Node.js. Run `npm install` in the repository root first.
set -e
cd "$(dirname "$0")"
ESBUILD=${ESBUILD:-npx esbuild}
$ESBUILD web-src/main.tsx --bundle --minify --jsx=automatic --format=iife --target=es2019 \
  --alias:grok/canvas=./web-src/shim.ts --define:process.env.NODE_ENV='"production"' \
  --outfile=web-src/www/app.js
cp web-src/www/index.html web-src/www/app.js project/assets/www/
echo "built web-src/www/app.js and copied it to project/assets/www/"
