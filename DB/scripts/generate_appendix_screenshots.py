#!/usr/bin/env python3
"""Run real MySQL queries and render their terminal output as appendix PNGs."""

from __future__ import annotations

import argparse
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parents[1]
OUTPUT_DIR = ROOT / "docs" / "appendix"
FONT_PATH = "/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc"


def run_mysql(socket: str, *, query: str | None = None, sql_file: Path | None = None) -> str:
    command = [
        "mysql",
        "--no-defaults",
        f"--socket={socket}",
        "-uroot",
        "--default-character-set=utf8mb4",
        "--table",
    ]
    input_text = None
    if query is not None:
        command.extend(["-e", query])
    elif sql_file is not None:
        input_text = sql_file.read_text(encoding="utf-8")
    else:
        raise ValueError("query or sql_file is required")

    completed = subprocess.run(
        command,
        input=input_text,
        text=True,
        capture_output=True,
        check=True,
        cwd=ROOT,
    )
    return completed.stdout.strip()


def get_font(size: int, *, mono: bool = False) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(FONT_PATH, size=size, index=1 if mono else 0)


def render_terminal(filename: str, title: str, command: str, output: str) -> None:
    lines = [f"mysql> {command}", *output.splitlines()]

    font_size = 22
    while font_size >= 15:
        body_font = get_font(font_size, mono=True)
        scratch = Image.new("RGB", (10, 10))
        scratch_draw = ImageDraw.Draw(scratch)
        max_text_width = max(
            scratch_draw.textbbox((0, 0), line, font=body_font)[2]
            for line in lines
        )
        if max_text_width <= 2380:
            break
        font_size -= 1

    title_font = get_font(34)
    subtitle_font = get_font(19)
    body_font = get_font(font_size, mono=True)
    footer_font = get_font(16)

    line_height = int(font_size * 1.62)
    body_width = max(1660, min(2500, max_text_width + 110))
    header_height = 118
    terminal_bar_height = 48
    terminal_padding = 34
    footer_height = 52
    terminal_height = terminal_bar_height + terminal_padding * 2 + len(lines) * line_height
    image_height = header_height + terminal_height + footer_height

    image = Image.new("RGB", (body_width, image_height), "#f3f4f6")
    draw = ImageDraw.Draw(image)

    draw.text((48, 24), title, font=title_font, fill="#111827")
    draw.text(
        (50, 75),
        "真实查询环境：MySQL 8.0.46 / edu_dw",
        font=subtitle_font,
        fill="#4b5563",
    )

    terminal_top = header_height
    draw.rounded_rectangle(
        (24, terminal_top, body_width - 24, terminal_top + terminal_height),
        radius=14,
        fill="#111827",
    )
    draw.rounded_rectangle(
        (24, terminal_top, body_width - 24, terminal_top + terminal_bar_height + 6),
        radius=14,
        fill="#1f2937",
    )
    draw.rectangle(
        (24, terminal_top + terminal_bar_height - 8, body_width - 24, terminal_top + terminal_bar_height + 6),
        fill="#1f2937",
    )
    for index, color in enumerate(("#ef4444", "#f59e0b", "#22c55e")):
        x = 52 + index * 30
        draw.ellipse((x, terminal_top + 15, x + 16, terminal_top + 31), fill=color)
    draw.text(
        (body_width // 2 - 95, terminal_top + 11),
        "mysql — edu_dw",
        font=footer_font,
        fill="#d1d5db",
    )

    y = terminal_top + terminal_bar_height + terminal_padding
    for index, line in enumerate(lines):
        if index == 0:
            color = "#67e8f9"
        elif "PASS:" in line:
            color = "#4ade80"
        elif line.startswith("+"):
            color = "#6b7280"
        else:
            color = "#f9fafb"
        draw.text((55, y), line, font=body_font, fill=color)
        y += line_height

    draw.text(
        (40, header_height + terminal_height + 15),
        "注：图中表格由脚本直接执行项目 SQL 后生成，未手工修改查询数值。",
        font=footer_font,
        fill="#6b7280",
    )

    image.save(OUTPUT_DIR / filename, format="PNG", optimize=True)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--socket", required=True, help="MySQL Unix socket path")
    args = parser.parse_args()
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    model_output = run_mysql(
        args.socket,
        query="""
        SELECT VERSION() AS `MySQL版本`;
        SELECT table_schema AS `数据库`,
               SUM(table_type = 'BASE TABLE') AS `数据表数`,
               SUM(table_type = 'VIEW') AS `视图数`
          FROM information_schema.tables
         WHERE table_schema IN ('edu_oltp', 'edu_dw')
         GROUP BY table_schema;
        SHOW FULL TABLES FROM edu_dw;
        """,
    )
    render_terminal(
        "A1_数据仓库初始化与表结构.png",
        "附录图 A-1  教务数据仓库初始化及表结构",
        "SHOW FULL TABLES FROM edu_dw;",
        model_output,
    )

    acceptance_output = run_mysql(
        args.socket,
        sql_file=ROOT / "sql" / "tests" / "01_acceptance.sql",
    )
    batch_output = run_mysql(
        args.socket,
        query="""
        SELECT batch_id AS `批次`, extract_from AS `抽取起点`,
               extract_to AS `抽取终点`, status AS `状态`,
               dimension_rows AS `维度处理行数`, fact_rows AS `事实处理行数`
          FROM edu_dw.etl_batch
         ORDER BY batch_id;
        SELECT COUNT(*) AS `事实表行数`
          FROM edu_dw.fact_academic_performance;
        """,
    )
    render_terminal(
        "A2_ETL批次与自动验收.png",
        "附录图 A-2  ETL 批次审计与自动验收结果",
        "SOURCE sql/tests/01_acceptance.sql;",
        f"{acceptance_output}\n{batch_output}",
    )

    transform_output = run_mysql(
        args.socket,
        query="""
        SELECT f.enrollment_id AS `选课ID`, s.student_no AS `学号`,
               c.course_code AS `课程号`, e.usual_score AS `平时`,
               e.midterm_score AS `期中`, e.final_score AS `期末`,
               f.total_score AS `总评`, f.letter_grade AS `等级`,
               f.grade_point AS `绩点`, IF(f.is_pass, '是', '否') AS `通过`
          FROM edu_dw.fact_academic_performance f
          JOIN edu_oltp.enrollment e ON e.enrollment_id = f.enrollment_id
          JOIN edu_oltp.student s ON s.student_id = e.student_id
          JOIN edu_oltp.course_offering o ON o.offering_id = e.offering_id
          JOIN edu_oltp.course c ON c.course_id = o.course_id
         ORDER BY f.enrollment_id
         LIMIT 10;
        """,
    )
    render_terminal(
        "A3_成绩ETL转换结果.png",
        "附录图 A-3  成绩事实表 ETL 转换结果",
        "SELECT 平时, 期中, 期末, 总评, 等级, 绩点, 是否通过 ... LIMIT 10;",
        transform_output,
    )

    rollup_output = run_mysql(
        args.socket,
        query="""
        SELECT
          CASE WHEN GROUPING(student_department_name) = 1
               THEN '全部学院' ELSE student_department_name END AS `学院`,
          CASE WHEN GROUPING(student_department_name) = 1 THEN '全部专业'
               WHEN GROUPING(major_name) = 1 THEN '学院小计'
               ELSE major_name END AS `专业`,
          CASE WHEN GROUPING(major_name) = 1 THEN '全部班级'
               WHEN GROUPING(class_name) = 1 THEN '专业小计'
               ELSE class_name END AS `班级`,
          COUNT(*) AS `修读人次`, ROUND(AVG(total_score), 2) AS `平均分`,
          ROUND(100 * AVG(is_pass), 2) AS `通过率(%)`
        FROM edu_dw.v_performance_detail
        GROUP BY student_department_name, major_name, class_name WITH ROLLUP;
        """,
    )
    render_terminal(
        "A4_OLAP上钻汇总.png",
        "附录图 A-4  班级—专业—学院 OLAP 上钻结果",
        "SELECT ... GROUP BY 学院, 专业, 班级 WITH ROLLUP;",
        rollup_output,
    )

    warning_output = run_mysql(
        args.socket,
        query="""
        SELECT t.term_code AS `学期`, s.student_no AS `学号`,
               s.student_name AS `姓名`, a.course_count AS `修读门数`,
               a.failed_course_count AS `不及格门数`,
               a.average_score AS `平均分`, a.average_attendance AS `出勤率(%)`,
               a.gpa AS `GPA`, a.warning_level AS `预警等级`,
               a.warning_reason AS `预警原因`
          FROM edu_dw.agg_student_term a
          JOIN edu_dw.dim_student s ON s.student_key = a.student_key
          JOIN edu_dw.dim_term t ON t.term_key = a.term_key
         WHERE a.warning_level <> '正常'
         ORDER BY FIELD(a.warning_level, '高风险', '中风险'),
                  t.term_code, s.student_no;
        """,
    )
    render_terminal(
        "A5_学业预警结果.png",
        "附录图 A-5  学生学期学业预警结果",
        "SELECT ... FROM agg_student_term WHERE warning_level <> '正常';",
        warning_output,
    )

    course_output = run_mysql(
        args.socket,
        query="""
        SELECT t.term_code AS `学期`, c.course_code AS `课程号`,
               c.course_name AS `课程`, te.teacher_name AS `教师`,
               a.enrollment_count AS `人数`, a.average_score AS `平均分`,
               a.pass_rate AS `通过率(%)`, a.average_attendance AS `出勤率(%)`,
               a.average_evaluation AS `评教均分`,
               a.evaluation_level AS `评估结论`
          FROM edu_dw.agg_course_term a
          JOIN edu_dw.dim_course c ON c.course_key = a.course_key
          JOIN edu_dw.dim_teacher te ON te.teacher_key = a.teacher_key
          JOIN edu_dw.dim_term t ON t.term_key = a.term_key
         ORDER BY t.term_code, a.average_evaluation DESC;
        """,
    )
    render_terminal(
        "A6_课程评估结果.png",
        "附录图 A-6  课程教学质量综合评估结果",
        "SELECT ... FROM agg_course_term ORDER BY 学期, 评教均分 DESC;",
        course_output,
    )

    incremental_output = run_mysql(
        args.socket,
        sql_file=ROOT / "sql" / "demo" / "01_incremental_change.sql",
    )
    render_terminal(
        "A7_SCD2与增量ETL.png",
        "附录图 A-7  学生转专业 SCD2 与成绩订正结果",
        "SOURCE sql/demo/01_incremental_change.sql;",
        incremental_output,
    )


if __name__ == "__main__":
    main()

