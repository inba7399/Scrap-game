#!/usr/bin/env bash
# Exports every model of art/kit to art/out/kit/<id>.glb. Usage: art/build-kit.sh [id ...]
# kit/_lib.sculta (palette, helpers) goes in front of each file. Then run: node tools/build-models.mjs kit
cd "$(dirname "$0")" || exit 1
export SCULTA="${SCULTA:-/d/Video V2/tools/sculta/bin/sculta.exe}"
mkdir -p out/kit
one() {
  local log
  if log=$(cat kit/_lib.sculta "kit/$1.sculta" | "$SCULTA" eval --scene --pivot origin --out "out/kit/$1.glb" - 2>&1); then echo "OK  $1"
  else echo "ERR $1"; echo "$log" | grep -E 'ERR|error' | cut -c1-400; return 1; fi
}
export -f one
if [ $# -gt 0 ]; then ids=("$@"); else
  ids=(); for f in kit/*.sculta; do n=$(basename "$f" .sculta); [[ $n == _* ]] || ids+=("$n"); done
fi
printf '%s\n' "${ids[@]}" | xargs -P 6 -I{} bash -c 'one {}' > out/kit.log; code=$?
grep -v '^OK' out/kit.log
echo "$(grep -c '^OK' out/kit.log) of ${#ids[@]} models exported"; rm -f out/kit.log
exit $code
