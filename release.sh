#!/bin/bash
# Sets the version and release date shown on the login page (app/release.json, copied into the build as release.json).
# Usage: ./release.sh <version> <releasedate>

VERSION=$1
RELDATE=$2

if [ -z "$VERSION" ] || [ -z "$RELDATE" ]; then
  echo -e "Version required.\nUsage: $0 version releasedate" >&2
  exit 1
fi

echo "Updating version to $VERSION"

DIR=$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )
printf '{\n  "version": "%s",\n  "releasedate": "%s"\n}\n' "$VERSION" "$RELDATE" > "$DIR/app/release.json"
