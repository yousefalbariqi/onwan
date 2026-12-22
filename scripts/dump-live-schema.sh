#!/bin/bash
# Takes the live database's STRUCTURE only (tables, columns, RLS policies,
# functions, indexes). No customer data. Read-only: changes nothing in the DB.
# Run from the bio.sa folder:  bash scripts/dump-live-schema.sh
set -euo pipefail
cd "$(dirname "$0")/.."

# Read DATABASE_URL from .env.local without printing it.
DATABASE_URL=$(grep -E '^DATABASE_URL=' .env.local | head -1 | cut -d= -f2- | sed -E 's/^["'\'']//; s/["'\'']$//')
[ -n "$DATABASE_URL" ] || { echo "DATABASE_URL غير موجود في .env.local"; exit 1; }

out="database/schema-live-$(date +%Y-%m-%d).sql"
pg_dump "$DATABASE_URL" --schema-only --schema=public --no-owner --file="$out"

# Safety check: the file must contain structure and no data rows.
if grep -qE '^COPY |^INSERT INTO' "$out"; then echo "تنبيه: الملف فيه بيانات — لا تستخدمه وأخبر Claude"; exit 1; fi
echo "تم: $out"
echo "الجداول: $(grep -c '^CREATE TABLE' "$out")  السياسات: $(grep -c '^CREATE POLICY' "$out")  الدوال: $(grep -c '^CREATE FUNCTION\|^CREATE OR REPLACE FUNCTION' "$out")"
