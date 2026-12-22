#!/bin/bash
# encode.sh <frames-dir> <out-dir>   intro = f0000..f0132 (133 frames), loop = f0132..f0227 (96 frames, seamless)
set -e
IN="$1"; OUT="$2"; mkdir -p "$OUT"
FPS=24
# loop: frames 132..227 -> a temp sequence starting at 0
L="$IN/../loopseq"; rm -rf "$L"; mkdir -p "$L"
for i in $(seq 0 95); do cp "$IN/$(printf f%04d.png $((132 + i)))" "$L/$(printf l%04d.png $i)"; done
enc() { # name pattern startnum frames vf suffix crf_vp9 crf_264
  local name=$1 pat=$2 start=$3 n=$4 vf=$5 sfx=$6 cv=$7 ch=$8
  ffmpeg -v error -y -framerate $FPS -start_number $start -i "$pat" -frames:v $n -vf "$vf,format=yuv420p" \
    -c:v libvpx-vp9 -crf $cv -b:v 0 -row-mt 1 -deadline good -cpu-used 2 -g 48 -an "$OUT/og-liquid-$name-$sfx.webm"
  ffmpeg -v error -y -framerate $FPS -start_number $start -i "$pat" -frames:v $n -vf "$vf,format=yuv420p" \
    -c:v libx264 -preset slow -crf $ch -profile:v high -movflags +faststart -an "$OUT/og-liquid-$name-$sfx.mp4"
}
DESK="scale=1920:1080:flags=lanczos"
SQ="crop=1080:1080:420:0,scale=720:720:flags=lanczos"
enc intro "$IN/f%04d.png" 0 133 "$DESK" 1080 ${CV:-34} ${CH:-23}
enc loop  "$L/l%04d.png"  0 96  "$DESK" 1080 ${CV:-34} ${CH:-23}
enc intro "$IN/f%04d.png" 0 133 "$SQ" sq ${CVS:-36} ${CHS:-26}
enc loop  "$L/l%04d.png"  0 96  "$SQ" sq ${CVS:-36} ${CHS:-26}
ffmpeg -v error -y -i "$IN/f0132.png" -vf "$DESK" -q:v 4 "$OUT/og-liquid-still-1080.jpg"
ffmpeg -v error -y -i "$IN/f0132.png" -vf "$SQ" -q:v 4 "$OUT/og-liquid-still-sq.jpg"
ls -l "$OUT"
