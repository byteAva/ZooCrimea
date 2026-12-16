#!/usr/bin/env bash
set -euo pipefail

# Резервное копирование PostgreSQL для проекта ЗооКрым.
# Пример добавления в crontab (ежедневно в 03:30):
#   30 3 * * * /var/www/zoocrim/scripts/backup-db.sh /var/backups/zoocrim

BACKUP_DIR="${1:-./backups}"
KEEP_DAYS="${KEEP_DAYS:-14}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

if [[ -f "${ROOT_DIR}/.env" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "${ROOT_DIR}/.env"
  set +a
fi

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "Ошибка: DATABASE_URL не задан." >&2
  exit 1
fi

mkdir -p "${BACKUP_DIR}"
STAMP="$(date +%Y%m%d_%H%M%S)"
OUT_FILE="${BACKUP_DIR}/zookrym_${STAMP}.sql.gz"

pg_dump "${DATABASE_URL}" | gzip -9 > "${OUT_FILE}"
echo "Резервная копия сохранена: ${OUT_FILE}"

# Удаляем копии старше KEEP_DAYS дней
find "${BACKUP_DIR}" -name "zookrym_*.sql.gz" -type f -mtime +"${KEEP_DAYS}" -delete
