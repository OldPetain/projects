#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

docker compose up -d --wait

echo "将依次输出学生SCD2历史版本、成绩订正结果和ETL批次审计三张表。"
docker compose exec -T -e MYSQL_PWD=edu_dw_pwd mysql \
  mysql --default-character-set=utf8mb4 --table -uroot < sql/demo/01_incremental_change.sql

