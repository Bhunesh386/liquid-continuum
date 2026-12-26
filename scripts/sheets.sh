#!/bin/bash
set -eu
base=${1:-.cache/matrix}
out=${2:-docs/validation/v10}
mkdir -p "$out"
for view in '' portrait-; do
 geometry=260x150
 if [[ -n $view ]]; then geometry=134x290; fi
 for dir in forward reverse; do
  frames=()
  for s in 01 03 05 06 08 10 12 14 16; do
   for p in 000 020 040 060 080 100; do
     frames+=("$base/$view$dir-$s-$p.jpg")
   done
  done
  montage "${frames[@]}" -background '#18232a' -tile 6x9 -geometry "$geometry+2+2" -quality 87 "$out/$view$dir.jpg"
 done
done
for w in 390 1440; do
 geometry=544x340
 if [[ $w = 390 ]]; then geometry=226x490; fi
 montage "$base"/settled-"$w"-*.jpg -background '#18232a' -tile 3x3 -geometry "$geometry+2+2" -quality 91 "$out/$w.jpg"
done
# Supply a retained V9.2 matrix to place each baseline beside its updated hold.
if [[ -n ${3:-} ]]; then
 for w in 390 1440; do
   geometry=800x500
   tile=2x3
   if [[ $w = 390 ]]; then geometry=288x624; tile=6x1; fi
   for row in "00 02 04" "07 09 11" "13 15 17"; do
     frames=()
     for id in $row; do
       frames+=("$3/settled-$w-$id.jpg" "$base/settled-$w-$id.jpg")
     done
     montage "${frames[@]}" -background '#19242a' -tile "$tile" -geometry "$geometry+2+2" -quality 93 "$out/pairs-$w-${row%% *}.jpg"
   done
 done
fi
