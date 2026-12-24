#!/bin/sh
# Local preview only: puts the Thmanyah fonts into dist/ (wiped by every build).
cd "$(dirname "$0")/.." && mkdir -p dist/_local-fonts && cp local-fonts/thmanyah/*.woff2 dist/_local-fonts/
