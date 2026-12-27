#!/usr/bin/env bash
# Refresh src/data/kursi_playlist/kursi_playlist.json from the YouTube playlist.
# Requires: yt-dlp and jq.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/src/data/kursi_playlist/kursi_playlist.json"

yt-dlp --flat-playlist -j "https://www.youtube.com/playlist?list=PL1N7o8_a8ugtYN75lUB6ExYHiKXVbHxAV" |
  jq -s 'to_entries | map({id: .value.id, episode_number: (.value.playlist_index // (.key + 1)), url: ("https://www.youtube.com/watch?v=" + .value.id), thumbnail: ("https://i.ytimg.com/vi/" + .value.id + "/hqdefault.jpg"), duration: .value.duration})' \
    >"$OUT"

echo "Updated $OUT"
