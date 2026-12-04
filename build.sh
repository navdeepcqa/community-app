#!/bin/bash
# Builds the Mifos X community app with the Angular CLI into dist/mifos-ng/browser and stamps it with its build
# identity (<meta name="build">, version.json). Used by `gradle war`; the Docker image runs the same steps.
# Exit the script if any command returns a non-true return value.
set -e
cd "$(dirname "${BASH_SOURCE[0]}")"

npm ci
npm run build
npm run test:tools
node ng/tools/patch-legacy-index.mjs dist/mifos-ng/browser/index.html "$(git rev-parse --short=8 HEAD 2>/dev/null || echo unknown)" \
  "$(node -p "require('@angular/core/package.json').version")"
