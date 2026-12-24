#!/usr/bin/env bash
# v436 한꺼번에 점검 — 커밋 전에 이것 하나만 돌린다
#   bash tests/all.sh            : 엔진 · 몽키 봇(짧게) · 브라우저(오프라인) · 화면 훑기
#   EMU=1 bash tests/all.sh      : + 에뮬레이터 온라인(e2e 온라인 · 둘이 함께) — 에뮬레이터를 먼저 켜 둔다
#       firebase emulators:start --only auth,firestore,database --project idle-69772
#       FIREBASE_PKG=<firebase@js/firebase-config.js 와 같은 판>/node_modules/firebase
#   HOURS=24 bash tests/all.sh   : 몽키 봇(엔진)을 길게 · MONKEY_SECS=600 이면 화면 몽키도 길게
#   v816 옛 게임(classic.html)은 새 기능을 멈췄다 — 옛 게임이 쓰는 파일이 안 바뀌었으면 옛 게임 묶음 아홉은 건너뛴다
#     OLD=1 bash tests/all.sh    : 옛 게임 묶음도 늘 돌린다 · BASE_REF=<커밋> : 견줄 곳(기본 origin/main)
#   세이브 하나 재현: node tests/replay.cjs <세이브.json>   (🐞 신고함에서 받은 세이브 · 몽키 봇이 남긴 tests/shots/soak-fail-*.json)
set -u
cd "$(dirname "$0")/.."
PORT=8123
if ! curl -s -o /dev/null "http://localhost:$PORT/"; then
  npx --yes http-server -p $PORT -s -c-1 . >/dev/null 2>&1 &
  SRV=$!; trap 'kill $SRV 2>/dev/null' EXIT
  for i in $(seq 1 40); do curl -s -o /dev/null "http://localhost:$PORT/" && break; sleep 0.25; done
fi
FAIL=()
# 새 게임만 쓰는 파일(js/s2 · index.html · 새 시즌 시험 · 문서 · 도구)만 바뀌었으면 1 — 그 밖은 옛 게임도 쓰는 것으로 본다(js/ · css/ · 규칙 · classic.html …)
#   sw.js · js/data.js는 판 번호 줄(ifu-vNNN)만 바뀐 것이면 안 바뀐 것으로
old_changed() {
  [ "${OLD:-}" = 1 ] && return 0
  local ref="${BASE_REF:-origin/main}" f
  git rev-parse -q --verify "$ref" >/dev/null 2>&1 || return 0   # 견줄 곳을 모르면 돌린다
  while IFS= read -r f; do
    case "$f" in
      js/s2/*|index.html|tests/s2.mjs|tests/s2ui.cjs|tests/s2cloud.cjs|tests/all.sh|docs/*|tools/*|art/s2/*|*.md) ;;
      sw.js|js/data.js) git diff "$ref" -- "$f" | grep -E '^[+-][^+-]' | grep -qv 'ifu-v[0-9]' && return 0 ;;
      *) return 0 ;;
    esac
  done < <(git -c core.quotepath=off diff --name-only "$ref"; git -c core.quotepath=off ls-files --others --exclude-standard)
  return 1
}
if old_changed; then OLDRUN=1; else OLDRUN=; echo "옛 게임이 쓰는 파일은 그대로 — 옛 게임 묶음은 건너뜀(다 돌리려면 OLD=1)"; fi
old() { if [ -n "$OLDRUN" ]; then run "$@"; fi; }
run() { local name="$1"; shift; echo; echo "━━ $name"; if "$@"; then echo "━━ $name ✓"; else echo "━━ $name ✗"; FAIL+=("$name"); fi; }
run "배선"        node tests/wiring.mjs
old "엔진"        node tests/world.mjs
run "새 시즌"     node tests/s2.mjs
old "몽키 봇"     env HOURS="${HOURS:-2}" node tests/soak.mjs
old "늦은 세이브 모든 창" env SECS=3 node tests/replay.cjs tests/shots/soak-end-sword-late.json
old "브라우저"    env -u FIREBASE_PKG node tests/e2e.cjs
old "화면 몽키"   env SECS="${MONKEY_SECS:-45}" node tests/monkey.cjs
old "화면 훑기"   node tests/sweep.cjs
old "컴퓨터 화면" node tests/desktop.cjs
run "새 시즌 화면" node tests/s2ui.cjs
if [ "${EMU:-}" = 1 ]; then
  old "온라인(에뮬레이터)" node tests/e2e.cjs
  old "둘이 함께(에뮬레이터)" node tests/online2.cjs
  run "새 시즌 서버 저장(에뮬레이터)" env NO_PROXY=127.0.0.1,localhost node tests/s2cloud.cjs
  run "규칙 공격(에뮬레이터)" env NO_PROXY=127.0.0.1,localhost node tests/rules.mjs
fi
echo
if [ ${#FAIL[@]} -eq 0 ]; then echo "✓ 전부 통과"; else echo "✗ 실패: ${FAIL[*]}"; exit 1; fi
