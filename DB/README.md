# 面向教务分析的数据仓库扩展实验

这是一个可直接运行的 MySQL 8 数据仓库实验项目。项目从模拟教务 OLTP 业务库出发，完成雪花模型、全量/增量 ETL、SCD Type 2、学业预警、课程评估和 OLAP 多维分析。

## 快速运行

环境要求：Docker Engine、Docker Compose v2。

```bash
./scripts/run_demo.sh
```

脚本会启动 MySQL、自动执行 `sql/init` 中的初始化文件，然后运行验收测试和全部 OLAP 查询。

如果当前环境无权访问 Docker daemon，但已经安装 MySQL 8.0 Server 和 Client，可使用不依赖 Docker 的本机临时实例：

```bash
./scripts/run_demo_local.sh
```

该脚本在 `/tmp` 创建一个无密码、无网络监听、仅使用 Unix socket 的临时 MySQL，执行同一套初始化、ETL、验收、OLAP 和 SCD2 增量演示 SQL，退出时自动关闭并清理临时数据。

连接信息：

- 地址：`127.0.0.1:3307`
- 用户：`root`
- 密码：`edu_dw_pwd`
- 业务库：`edu_oltp`
- 数据仓库：`edu_dw`

演示增量 ETL 与 SCD2：

```bash
./scripts/run_incremental_demo.sh
```

该脚本模拟一名学生转专业和一条成绩订正，输出学生历史版本、变化后的事实记录和最近 ETL 批次。

独立运行十万级大数据压力测试：

```bash
./scripts/run_large_demo_local.sh 100000 | tee stress-output.txt
```

参数是目标事实条数，允许范围为 44～1000000，省略时默认 100000。压测使用独立临时 MySQL，不改变44条记录的教学演示数据；结束时会输出源/仓数量核对、全量 ETL 耗时、吞吐率、预警分布和课程评估汇总。


如果要从头重新初始化，可执行以下命令。注意：这会删除本项目的 Docker 数据卷及其中的实验数据。

```bash
docker compose down -v
./scripts/run_demo.sh
```

## 数据仓库模型

事实表 `fact_academic_performance` 的粒度是：**一名学生在一次开课中的一次最终成绩记录**。它包含原始成绩、统一计算的总评、绩点、通过标记、获得学分、出勤率和评教分等度量。

```mermaid
erDiagram
    DIM_DEPARTMENT ||--o{ DIM_MAJOR : contains
    DIM_MAJOR ||--o{ DIM_CLASS : contains
    DIM_CLASS ||--o{ DIM_STUDENT : classifies
    DIM_DEPARTMENT ||--o{ DIM_COURSE : owns
    DIM_DEPARTMENT ||--o{ DIM_TEACHER : employs
    DIM_DATE ||--o{ DIM_TERM : bounds
    DIM_STUDENT ||--o{ FACT_ACADEMIC_PERFORMANCE : student
    DIM_COURSE ||--o{ FACT_ACADEMIC_PERFORMANCE : course
    DIM_TEACHER ||--o{ FACT_ACADEMIC_PERFORMANCE : teacher
    DIM_TERM ||--o{ FACT_ACADEMIC_PERFORMANCE : term
```

学生、课程、教师采用 SCD Type 2；组织和学期采用 Type 1。`effective_from`、`effective_to`、`is_current` 保存历史版本。学院—专业—班级—学生构成雪花层级。

## ETL 规则

`sp_run_academic_etl()` 是事务化增量 ETL：

1. 从 `etl_watermark.last_success_at` 读取上次成功水位线。
2. 按 `updated_at` 抽取变化数据。
3. 计算维度哈希，关闭变化的 SCD2 旧版本并写入新版本。
4. 统一计算总评：`平时 × 30% + 期中 × 20% + 期末 × 50%`。
5. 派生绩点、等级、是否通过、获得学分和是否重修。
6. 使用业务主键 Upsert 事实表，保证重跑幂等。
7. 刷新学生学期预警和课程学期评估汇总。
8. 仅在事务成功后推进水位线；异常时回滚并记录失败批次。

## 目录

```text
.
├── docker-compose.yml
├── docs/
│   └── 实验报告.md
├── scripts/
│   ├── run_demo.sh
│   ├── run_demo_local.sh
│   ├── run_large_demo_local.sh
│   └── run_incremental_demo.sh
└── sql/
    ├── init/       # OLTP、DW、ETL 与首次装载
    ├── analysis/   # 上钻、下钻、切片、切块、旋转、窗口分析
    ├── demo/       # 增量 ETL 演示
    ├── stress/     # 大数据生成与性能汇总
    └── tests/      # 自动验收
```

详细设计、实验步骤和实测结论见 [`docs/实验报告.md`](docs/实验报告.md)。

### 这个实验是在原有教务管理系统的基础上，扩展了一个用于教学分析的数据仓库。
主要完成了四部分工作：
1. 建立数据仓库模型
   以学生选课成绩为事实表，设置学生、课程、教师、学期、班级、专业和学院等维度，形成雪花型模型。
2. 实现 ETL
   将业务数据库中的教务数据抽取到数据仓库，按照“平时30%＋期中20%＋期末50%”计算总评，并生成等级、绩点、是否通过和获得学分等指标。同时使用水位线实现增量更新，用 SCD Type 2 保存学生转专业等历史变化。
3. 实现 OLAP 分析
   完成班级到专业、学院的上钻，学年到学期、课程的下钻，以及切片、切块、旋转和专业内排名等分析。
4. 实现实际应用
   根据不及格门数、平均分和出勤率进行学业预警；根据平均分、通过率、出勤率和评教分数进行课程评估。
最终系统装载了44条成绩事实，并通过自动测试验证了转换公式、历史版本、增量ETL和重复执行的正确性。
