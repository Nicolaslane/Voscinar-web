#!/bin/bash
# dokonci.sh EXPORT PODKLADY NOC PYTHON format scena krok – zloží záber, dopočíta medzisnímky, uzavrie slučku a zakóduje pre web
set -e; EX=$1; P=$2; D=$3/$5$6; PY=$4; F=$5; I=$6; K=$7; cd "$(dirname "$0")/.."
$PY render/spoj.py $EX $P $D $I $D/z.mp4 $K
[ $F = mobil ] && Z=m || Z=p; V=public/film/$Z$((I + 1))
ffmpeg -y -loglevel error -i $D/z.mkv -vf "minterpolate=fps=24:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1:scd=none" -c:v ffv1 $D/h.mkv
rm -f $D/s.mkv; $PY render/sypanie.py $EX $D $I $D/s.mkv $K
[ -f $D/s.mkv ] && ffmpeg -y -loglevel error -i $D/h.mkv -i $D/s.mkv -filter_complex "[0:v][1:v]overlay=eof_action=pass:format=auto" -c:v ffv1 $D/h2.mkv && mv $D/h2.mkv $D/h.mkv
T=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $D/h.mkv); X=0.5
# koniec sa prelne do začiatku: výstup začína v čase X a končí prelnutím do snímok 0–X
G="[0:v]split[a][b];[a]trim=start=$X,setpts=PTS-STARTPTS,settb=1/24,fps=24[c];[b]trim=end=$X,setpts=PTS-STARTPTS,settb=1/24,fps=24[d];[c][d]xfade=transition=fade:duration=$(python3 -c "print($X-1/24)"):offset=$(python3 -c "print($T-2*$X)"),scale=${8:-iw:ih}:flags=lanczos,format=yuv420p[v]"
# rozbiehajúce sa stroje (prvý záber) sa neprelínajú, ale strihnú cez krátke stmavenie
[ $I = 0 ] && G="[0:v]fade=t=in:st=0:d=0.35,fade=t=out:st=$(python3 -c "print($T-.4)"):d=0.35,scale=${8:-iw:ih}:flags=lanczos,format=yuv420p[v]"
ffmpeg -y -loglevel error -i $D/h.mkv -filter_complex "$G" -map "[v]" -an -c:v libx264 -preset slow -crf ${CRF:-24} -profile:v high -tune film -x264-params aq-mode=3 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -movflags +faststart $V.mp4
ffmpeg -y -loglevel error -ss $([ $I = 0 ] && echo 0.5 || echo 0) -i $V.mp4 -frames:v 1 $D/prvy.png; $PY -c "from PIL import Image; Image.open('$D/prvy.png').convert('RGB').save('$V.webp', quality=80, method=6)"
ls -la $V.mp4 $V.webp | awk '{print $5,$9}'; ffprobe -v error -show_entries stream=width,height,nb_frames,duration -of csv=p=0 $V.mp4
