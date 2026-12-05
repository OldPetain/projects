#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

for required_command in mysqld mysql mysqladmin; do
  if ! command -v "$required_command" >/dev/null 2>&1; then
    echo "缺少命令：$required_command。请安装 MySQL 8.0 Server 和 Client。" >&2
    exit 1
  fi
done

demo_temp_dir="$(mktemp -d /tmp/edu-dw-local.XXXXXX)"
demo_socket="$demo_temp_dir/mysql.sock"
demo_log="$demo_temp_dir/error.log"
demo_pid="$demo_temp_dir/mysql.pid"
server_process_id=""

cleanup() {
  if [[ -S "$demo_socket" ]]; then
    mysqladmin --no-defaults --socket="$demo_socket" -uroot shutdown >/dev/null 2>&1 || true
  fi
  if [[ -n "$server_process_id" ]]; then
    wait "$server_process_id" >/dev/null 2>&1 || true
  fi
  rm -rf -- "$demo_temp_dir"
}
trap cleanup EXIT INT TERM

echo "[1/6] 初始化临时 MySQL 数据目录"
mysqld --no-defaults \
  --initialize-insecure \
  --datadir="$demo_temp_dir" \
  --log-error="$demo_log"

echo "[2/6] 启动仅使用本地 Unix socket 的 MySQL"
mysqld --no-defaults \
  --datadir="$demo_temp_dir" \
  --socket="$demo_socket" \
  --pid-file="$demo_pid" \
  --log-error="$demo_log" \
  --skip-networking \
  --mysqlx=OFF \
  --character-set-server=utf8mb4 \
  --collation-server=utf8mb4_0900_ai_ci &
server_process_id=$!

server_ready=false
for _ in $(seq 1 100); do
  if mysqladmin --no-defaults --socket="$demo_socket" -uroot ping >/dev/null 2>&1; then
    server_ready=true
    break
  fi
  if ! kill -0 "$server_process_id" >/dev/null 2>&1; then
    break
  fi
  sleep 0.2
done

if [[ "$server_ready" != true ]]; then
  echo "临时 MySQL 启动失败，错误日志如下：" >&2
  tail -80 "$demo_log" >&2
  exit 1
fi

mysql_command=(
  mysql
  --no-defaults
  --socket="$demo_socket"
  -uroot
  --default-character-set=utf8mb4
  --table
)

echo "[3/6] 创建 OLTP、数据仓库并执行首次 ETL"
for sql_file in sql/init/*.sql; do
  echo "      执行 $sql_file"
  "${mysql_command[@]}" < "$sql_file"
done

echo "[4/6] 运行自动验收"
"${mysql_command[@]}" < sql/tests/01_acceptance.sql

echo "[5/6] 运行 OLAP 分析"
echo "      将依次输出 Q1上钻、Q2下钻、Q3切片、Q4切块、Q5旋转、Q6学业预警、Q7课程评估、Q8窗口排名。"
"${mysql_command[@]}" < sql/analysis/01_olap_queries.sql

echo "[6/6] 演示增量 ETL、SCD Type 2 与成绩订正"
echo "      将依次输出学生SCD2历史版本、成绩订正结果和ETL批次审计三张表。"
"${mysql_command[@]}" < sql/demo/01_incremental_change.sql

echo "本机演示完成；临时数据库将在脚本退出时自动关闭并删除。"

