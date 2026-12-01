#!/bin/bash
# Builds the Mifos X community app with the Angular CLI (slice S0b: no Bower, Grunt, RequireJS, Compass or Ruby).
# Exit the script if any command returns a non-true return value.
set -e

npm ci
npm run build
npm run test:tools
node ng/tools/patch-legacy-index.mjs dist/mifos-ng/browser/index.html "$(git rev-parse --short=8 HEAD)" \
  "$(node -p "require('@angular/core/package.json').version")" "$(node -p "require('angular/package.json').version")"
