#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

docker compose up -d --wait

echo "[1/2] 运行验收测试"
docker compose exec -T -e MYSQL_PWD=edu_dw_pwd mysql \
  mysql --default-character-set=utf8mb4 --table -uroot < sql/tests/01_acceptance.sql

echo "[2/2] 运行 OLAP 分析"
echo "      将依次输出 Q1上钻、Q2下钻、Q3切片、Q4切块、Q5旋转、Q6学业预警、Q7课程评估、Q8窗口排名。"
docker compose exec -T -e MYSQL_PWD=edu_dw_pwd mysql \
  mysql --default-character-set=utf8mb4 --table -uroot < sql/analysis/01_olap_queries.sql

echo "完成。MySQL 地址：127.0.0.1:3307，用户 root，密码 edu_dw_pwd"

