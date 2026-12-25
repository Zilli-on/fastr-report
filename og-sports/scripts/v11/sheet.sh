# usage: sheet.sh dir out  (tiles the six newest-named pngs t*.png in 2 columns)
cd "$1"; f=( $(ls t*.png | head -6) ); n=${#f[@]}
ins=""; for x in "${f[@]}"; do ins="$ins -i $x"; done
ffmpeg -v error -y $ins -filter_complex "xstack=inputs=$n:layout=0_0|w0_0|0_h0|w0_h0|0_h0+h0|w0_h0+h0" "$2"
