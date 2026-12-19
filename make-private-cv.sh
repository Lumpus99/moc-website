#!/bin/sh
# Builds a copy of the resume with your phone number, for sending to companies.
# The number is never written into the public files, and the output PDF is git-ignored.
#
#   ./make-private-cv.sh "(812) 555-0123"
#
set -e
[ -n "$1" ] || { echo 'Usage: ./make-private-cv.sh "(812) 555-0123"'; exit 1; }
cd "$(dirname "$0")"
PHONE=$(python3 -c 'import sys, urllib.parse; print(urllib.parse.quote(sys.argv[1]))' "$1")
OUT="Mert_Onur_Cakiroglu_Resume.pdf"
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --no-pdf-header-footer \
  --virtual-time-budget=15000 --print-to-pdf="$OUT" "file://$PWD/cv-source.html#phone=$PHONE" 2>/dev/null
echo "Wrote $PWD/$OUT"
