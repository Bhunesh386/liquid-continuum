#!/bin/bash
set -eu
base=${1:-.cache/matrix}
mkdir -p docs/validation
for dir in forward reverse; do
 frames=()
 for s in 01 03 05 06 08 10 12 14 16; do
  for p in 000 020 040 060 080 100;do
    frames+=("$base/$dir-$s-$p.jpg")
  done
 done
 montage "${frames[@]}" -background '#18232a' -tile 6x9 -geometry 260x150+2+2 "docs/validation/$dir.jpg"
done
for w in 390 1440; do
 montage "$base"/settled-"$w"-*.jpg -background '#18232a' -tile 3x3 -geometry 410x340+2+2 "docs/validation/$w.jpg"
done
