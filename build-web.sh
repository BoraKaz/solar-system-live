#!/bin/bash
# Rebuild the bundled web app (web-src/www/app.js) from web-src/app.tsx and copy it
# into the Android project (project/assets/www/app.js).
# Requires Node.js and esbuild + React 18:  npm install esbuild react@18 react-dom@18
set -e
cd "$(dirname "$0")"
ESBUILD=${ESBUILD:-npx esbuild}
$ESBUILD web-src/main.tsx --bundle --minify --format=iife --target=es2019 \
  --alias:grok/canvas=./web-src/shim.ts --define:process.env.NODE_ENV='"production"' \
  --outfile=web-src/www/app.js
cp web-src/www/index.html web-src/www/app.js project/assets/www/
echo "built web-src/www/app.js and copied it to project/assets/www/"
