USE edu_dw;

SELECT '【规模核对】源业务记录、事实记录和当前学生维度数量。' AS `本表内容`;
SELECT
    (SELECT COUNT(*) FROM edu_oltp.enrollment) AS `源成绩记录数`,
    (SELECT COUNT(*) FROM fact_academic_performance) AS `成绩事实数`,
    (SELECT COUNT(*) FROM edu_oltp.student) AS `源学生数`,
    (SELECT COUNT(*) FROM dim_student WHERE is_current = TRUE) AS `当前学生维度数`;

SELECT '【ETL性能】首次全量批次的处理行数、耗时和事实装载吞吐率。' AS `本表内容`;
SELECT batch_id AS `批次`, status AS `状态`,
       dimension_rows AS `维度处理行数`, fact_rows AS `事实处理行数`,
       ROUND(TIMESTAMPDIFF(MICROSECOND, started_at, finished_at) / 1000000, 3)
         AS `耗时(秒)`,
       ROUND(fact_rows / NULLIF(
         TIMESTAMPDIFF(MICROSECOND, started_at, finished_at) / 1000000, 0
       ), 0) AS `事实行/秒`
  FROM etl_batch
 ORDER BY batch_id
 LIMIT 1;

SELECT '【学业预警分布】按学期和预警等级统计学生数量。' AS `本表内容`;
SELECT t.term_code AS `学期`, a.warning_level AS `预警等级`,
       COUNT(*) AS `学生数`, ROUND(AVG(a.average_score), 2) AS `平均成绩`
  FROM agg_student_term a
  JOIN dim_term t ON t.term_key = a.term_key
 GROUP BY t.term_code, a.warning_level
 ORDER BY t.term_code, FIELD(a.warning_level, '高风险', '中风险', '正常');

SELECT '【课程评估汇总】大规模事实数据下的课程平均分、通过率与评教结果。'
       AS `本表内容`;
SELECT t.term_code AS `学期`, c.course_code AS `课程号`,
       c.course_name AS `课程`, a.enrollment_count AS `修读人数`,
       a.average_score AS `平均分`, a.pass_rate AS `通过率(%)`,
       a.average_evaluation AS `评教均分`, a.evaluation_level AS `评估结论`
  FROM agg_course_term a
  JOIN dim_course c ON c.course_key = a.course_key
  JOIN dim_term t ON t.term_key = a.term_key
 ORDER BY t.term_code, c.course_code;

