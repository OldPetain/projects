#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

target_fact_count="${1:-100000}"

if [[ ! "$target_fact_count" =~ ^[0-9]+$ ]]; then
  echo "用法：$0 [目标事实条数]，例如：$0 100000" >&2
  exit 1
fi

if (( target_fact_count < 44 || target_fact_count > 1000000 )); then
  echo "目标事实条数必须在 44 到 1000000 之间。" >&2
  exit 1
fi

for required_command in mysqld mysql mysqladmin; do
  if ! command -v "$required_command" >/dev/null 2>&1; then
    echo "缺少命令：$required_command。请安装 MySQL 8.0 Server 和 Client。" >&2
    exit 1
  fi
done

stress_temp_dir="$(mktemp -d /tmp/edu-dw-stress.XXXXXX)"
stress_socket="$stress_temp_dir/mysql.sock"
stress_log="$stress_temp_dir/error.log"
stress_pid="$stress_temp_dir/mysql.pid"
server_process_id=""

cleanup() {
  if [[ -S "$stress_socket" ]]; then
    mysqladmin --no-defaults --socket="$stress_socket" -uroot shutdown >/dev/null 2>&1 || true
  fi
  if [[ -n "$server_process_id" ]]; then
    wait "$server_process_id" >/dev/null 2>&1 || true
  fi
  rm -rf -- "$stress_temp_dir"
}
trap cleanup EXIT INT TERM

echo "[1/7] 初始化压测专用临时 MySQL"
mysqld --no-defaults \
  --initialize-insecure \
  --datadir="$stress_temp_dir" \
  --log-error="$stress_log"

echo "[2/7] 启动无网络监听的临时 MySQL"
mysqld --no-defaults \
  --datadir="$stress_temp_dir" \
  --socket="$stress_socket" \
  --pid-file="$stress_pid" \
  --log-error="$stress_log" \
  --skip-networking \
  --mysqlx=OFF \
  --character-set-server=utf8mb4 \
  --collation-server=utf8mb4_0900_ai_ci &
server_process_id=$!

server_ready=false
for _ in $(seq 1 100); do
  if mysqladmin --no-defaults --socket="$stress_socket" -uroot ping >/dev/null 2>&1; then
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
  tail -80 "$stress_log" >&2
  exit 1
fi

mysql_command=(
  mysql
  --no-defaults
  --socket="$stress_socket"
  -uroot
  --default-character-set=utf8mb4
  --table
)

echo "[3/7] 创建 OLTP、数据仓库与 ETL 过程（暂不执行首次装载）"
for sql_file in \
  sql/init/00_databases.sql \
  sql/init/01_oltp_schema.sql \
  sql/init/02_oltp_seed.sql \
  sql/init/03_dw_schema.sql \
  sql/init/04_etl_procedures.sql; do
  echo "      执行 $sql_file"
  "${mysql_command[@]}" < "$sql_file"
done

echo "[4/7] 生成目标为 ${target_fact_count} 条的源选课成绩数据"
"${mysql_command[@]}" < sql/stress/01_generate_large_source.sql
"${mysql_command[@]}" -e \
  "CALL edu_oltp.sp_generate_stress_data(${target_fact_count});"
"${mysql_command[@]}" -e \
  "SELECT COUNT(*) AS 源学生数 FROM edu_oltp.student; SELECT COUNT(*) AS 源成绩记录数 FROM edu_oltp.enrollment;"

echo "[5/7] 执行首次全量 ETL"
"${mysql_command[@]}" < sql/init/05_initial_load.sql

echo "[6/7] 验证源/仓数量、维度完整性和转换规则"
"${mysql_command[@]}" < sql/tests/02_stress_acceptance.sql

echo "[7/7] 输出规模、ETL性能、预警和课程评估汇总"
"${mysql_command[@]}" < sql/stress/02_benchmark_summary.sql

echo "大数据压力测试完成；临时数据库将在脚本退出时自动关闭并删除。"

