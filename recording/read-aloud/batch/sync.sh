# On this PC: copies every finished clip home as it is made, so a stopped machine can't lose them.
# Usage: bash sync.sh <pod id> <token file> <batch folder>
U="https://$1-8000.proxy.runpod.net/$(cat "$2")"; B="$3"; mkdir -p "$B/out"; bad=0
while true; do
  # list the scores first, then fetch: a clip named in the list is always finished
  if curl -s -f -m 60 -o "$B/scores.new" "$U/scores.jsonl"; then
    bad=0
    # a sentence listed twice was read again (the second try was better): fetch it again
    awk -F'"' '{n[$4]++} END {for (k in n) print k, n[k]}' "$B/scores.new" | while read -r k n; do
      [ -s "$B/out/$k.ogg" ] && [ "$(cat "$B/out/$k.n" 2>/dev/null)" = "$n" ] && continue
      curl -s -f -m 60 -o "$B/out/$k.tmp" "$U/out/$k.ogg" && mv "$B/out/$k.tmp" "$B/out/$k.ogg" && echo "$n" > "$B/out/$k.n" || rm -f "$B/out/$k.tmp"
    done
    mv "$B/scores.new" "$B/scores.jsonl"
  else bad=$((bad+1)); fi
  L=$(curl -s -f -m 30 "$U/gen.log" | tr '\r' '\n' | grep -E "min left|still below|ALL DONE|judge failed|Traceback \(most" | tail -1)
  echo "$(date +%H:%M) $(ls "$B/out" | grep -c ogg$) home | $L" | tee -a "$B/sync.log"
  if [ "$L" = "ALL DONE" ]; then [ -n "$last" ] && break; last=1; sleep 5; continue; fi
  case "$L" in *Traceback*) echo "STOPPED: $L"; exit 1;; esac
  [ $bad -ge 6 ] && { echo "STOPPED: can't reach the machine"; exit 1; }
  sleep 180
done
rm -f "$B"/out/*.n; echo "ALL HOME: $(ls "$B/out" | wc -l) clips"
