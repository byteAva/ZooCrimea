#!/usr/bin/env bash
set -euo pipefail

# Упаковка проекта ЗооКрым в ZIP-архив zoocrim_v_<N>.zip (macOS / Linux)
# Исключает .env, .env.*, node_modules, .next, .git, backups, archives, *.log.
#
# Использование:
#   bash scripts/pack.sh                 # сохранит в ./archives/zoocrim_v_<N>.zip
#   bash scripts/pack.sh /path/to/out    # сохранит в указанную папку

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
OUT_DIR="${1:-${ROOT_DIR}/archives}"
VERSION_FILE="${ROOT_DIR}/.archive-version"
PREFIX="zoocrim_v_"

mkdir -p "${OUT_DIR}"
OUT_DIR="$(cd "${OUT_DIR}" && pwd)"

# Если нет системной утилиты zip, используем кроссплатформенный Node-скрипт
if ! command -v zip >/dev/null 2>&1; then
  exec node "${SCRIPT_DIR}/pack.mjs" "${OUT_DIR}"
fi

max_version_in_dir() {
  local dir="$1"
  local max=0
  local f base num
  shopt -s nullglob
  for f in "${dir}"/${PREFIX}*.zip "${dir}"/${PREFIX}*.tar.gz; do
    base="$(basename "${f}")"
    if [[ "${base}" =~ ^zoocrim_v_([0-9]+)\.(zip|tar\.gz)$ ]]; then
      num=$((10#${BASH_REMATCH[1]}))
      if (( num > max )); then
        max="${num}"
      fi
    fi
  done
  shopt -u nullglob
  echo "${max}"
}

saved_ver=0
if [[ -f "${VERSION_FILE}" ]]; then
  raw="$(tr -d '[:space:]' < "${VERSION_FILE}")"
  if [[ "${raw}" =~ ^[0-9]+$ ]]; then
    saved_ver=$((10#${raw}))
  fi
fi

root_max="$(max_version_in_dir "${ROOT_DIR}")"
out_max="$(max_version_in_dir "${OUT_DIR}")"

current_max="${saved_ver}"
(( root_max > current_max )) && current_max="${root_max}"
(( out_max > current_max )) && current_max="${out_max}"

next_ver=$((current_max + 1))
archive_name="${PREFIX}${next_ver}.zip"
archive_path="${OUT_DIR}/${archive_name}"

# Временно записываем новую версию, чтобы она попала в архив (при ошибке откатим)
prev_exists=0
prev_content=""
if [[ -f "${VERSION_FILE}" ]]; then
  prev_exists=1
  prev_content="$(cat "${VERSION_FILE}")"
fi

restore_on_err() {
  if (( prev_exists == 1 )); then
    printf '%s\n' "${prev_content}" > "${VERSION_FILE}"
  else
    rm -f "${VERSION_FILE}"
  fi
  rm -f "${archive_path}"
}
trap restore_on_err ERR

printf '%s\n' "${next_ver}" > "${VERSION_FILE}"

(
  cd "${ROOT_DIR}"
  zip -r -q "${archive_path}" . \
    -x ".env" \
    -x ".env.*" \
    -x "*/.env" \
    -x "*/.env.*" \
    -x "node_modules/*" \
    -x ".next/*" \
    -x ".git/*" \
    -x "out/*" \
    -x "build/*" \
    -x "dist/*" \
    -x "backups/*" \
    -x "archives/*" \
    -x ".turbo/*" \
    -x "coverage/*" \
    -x "*.log" \
    -x "*.tsbuildinfo" \
    -x ".DS_Store" \
    -x "Thumbs.db" \
    -x "zoocrim_v_*.zip" \
    -x "zoocrim_v_*.tar.gz"
)

trap - ERR

size_human="$(du -h "${archive_path}" | awk '{print $1}')"
echo "Готово: ${archive_path}"
echo "Версия: v${next_ver} | Размер: ${size_human}"
