#!/bin/bash
# Exports every art/parts/<id>.sculta to art/out/parts/<id>.glb.
#   bash art/build-parts.sh [id ...]                     export (all parts when no id is given)
#   PREVIEW=<folder> bash art/build-parts.sh [id ...]    also draw <id>_iso.png and <id>_front.png there, with moving nodes in place
cd "$(dirname "$0")/.." || exit 1
S="${SCULTA:-/d/Video V2/tools/sculta/bin/sculta.exe}"
export S PREVIEW
mkdir -p art/out/parts
[ -n "$PREVIEW" ] && mkdir -p "$PREVIEW"
one() {
  src="art/parts/$1.sculta"
  { echo "P=0"; cat art/parts/_lib.sculta; sed '/^#PREVIEW/,$d' "$src"; } | "$S" eval --scene --pivot origin --out "art/out/parts/$1.glb" 2>&1 | grep -aE '^(OK|ERR)|error|WT=[^o]|NM=[1-9]' | sed "s/^/$1: /" | cut -c1-400
  [ -z "$PREVIEW" ] && return
  for v in iso front; do
    { echo "P=1"; cat art/parts/_lib.sculta "$src"; } | "$S" eval --scene --render "$PREVIEW/$1_$v.png" --view $v --size "${SIZE:-420}" 2>&1 | grep -aE '^ERR|error' | sed "s/^/$1 $v: /" | cut -c1-400
  done
}
export -f one
if [ $# -gt 0 ]; then ids="$*"; else ids=$(ls art/parts | grep -v '^_' | sed 's/\.sculta$//'); fi
printf '%s\n' $ids | xargs -P "${JOBS:-2}" -I{} bash -c 'one {}'
