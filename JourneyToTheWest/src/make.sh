#!/bin/bash
# Draws the book and writes ../pages/*.webp, ../index.html and ../journey-to-the-west.pdf (needs python3 with numpy, shapely, pillow, fonttools, brotli; node with playwright)
set -e; cd "$(dirname "$0")"; O=${1:-/tmp/jttw}; mkdir -p "$O" ../pages
seq 1 24 | xargs -P4 -n6 python3 build.py "$O"
seq 1 24 | xargs -P4 -n6 node export.js "$O" png 1500 & node export.js "$O" pdf ../journey-to-the-west.pdf & wait
python3 reader.py "$O"
