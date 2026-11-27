#!/usr/bin/env bash
# Task board: reads frontmatter from docs/memory/tasks/*.md.
# Usage: scripts/tasks.sh            full board + claimable list
#        scripts/tasks.sh --claimable [lane]   only claimable ids (lane: a|b|any)
set -euo pipefail
cd "$(dirname "$0")/.."
DIR=docs/memory/tasks

field() { # field <file> <key>
  awk -v k="$2" 'NR==1&&$0=="---"{f=1;next} f&&$0=="---"{exit} f{
    i=index($0,":"); if(i&&substr($0,1,i-1)==k){v=substr($0,i+1); sub(/^ +/,"",v); gsub(/^"|"$/,"",v); print v; exit}}' "$1"
}

declare -A STATUS
files=("$DIR"/T-*.md)
for f in "${files[@]}"; do STATUS[$(field "$f" id)]=$(field "$f" status); done

claimable() { # claimable <file> -> 0/1
  local f=$1 st deps nh
  st=$(field "$f" status); nh=$(field "$f" needs_human)
  [[ $st == ready && $nh != true ]] || return 1
  deps=$(field "$f" depends_on | tr -d '[] ' | tr ',' ' ')
  for d in $deps; do [[ ${STATUS[$d]:-missing} == done ]] || return 1; done
  return 0
}

if [[ ${1:-} == --claimable ]]; then
  want=${2:-}
  for f in "${files[@]}"; do
    if claimable "$f"; then
      l=$(field "$f" lane)
      if [[ -z $want || $l == "$want" || $l == any ]]; then field "$f" id; fi
    fi
  done
  exit 0
fi

printf '%-6s %-12s %-4s %-14s %-24s %s\n' ID STATUS LANE OWNER DEPENDS TITLE
for f in "${files[@]}"; do
  printf '%-6s %-12s %-4s %-14s %-24s %s\n' "$(field "$f" id)" "$(field "$f" status)" "$(field "$f" lane)" \
    "$(field "$f" owner)" "$(field "$f" depends_on)" "$(field "$f" title)"
done
echo
echo "Claimable now:"
any=0
for f in "${files[@]}"; do
  if claimable "$f"; then echo "  $(field "$f" id) [lane $(field "$f" lane)] $(field "$f" title)"; any=1; fi
done
[[ $any == 1 ]] || echo "  (none)"
echo
echo "Blocked / needs human:"
for f in "${files[@]}"; do
  st=$(field "$f" status); nh=$(field "$f" needs_human)
  if [[ $st == blocked || ( $nh == true && $st != done ) ]]; then
    echo "  $(field "$f" id) $(field "$f" title) — $(field "$f" blocked_on)"
  fi
done
