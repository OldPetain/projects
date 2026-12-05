-- 增量演示：学生转专业（触发学生 SCD2）+ 成绩订正（更新事实与预警）。
USE edu_oltp;

UPDATE student
   SET class_id = 102,
       updated_at = NOW(6)
 WHERE student_id = 2;

UPDATE enrollment
   SET final_score = 65,
       updated_at = NOW(6)
 WHERE enrollment_id = 27;

USE edu_dw;
CALL sp_run_academic_etl();

SELECT '【增量结果1：学生SCD2历史版本】同一学生保留转专业前后的两个版本；旧版本已失效，新版本为当前版本。'
       AS `本表分析内容`;
SELECT student_id AS `学生ID`, student_no AS `学号`,
       student_name AS `姓名`, class_key AS `班级代理键`,
       effective_from AS `生效时间`, effective_to AS `失效时间`,
       IF(is_current, '是', '否') AS `是否当前版本`
  FROM dim_student
 WHERE student_id = 2
 ORDER BY effective_from;

SELECT '【增量结果2：成绩订正】期末成绩由46改为65后，ETL重新计算总评、绩点、等级和通过状态。'
       AS `本表分析内容`;
SELECT enrollment_id AS `选课ID`, total_score AS `订正后总评`,
       grade_point AS `绩点`, letter_grade AS `等级`,
       IF(is_pass, '是', '否') AS `是否通过`,
       source_updated_at AS `源数据更新时间`
  FROM fact_academic_performance
 WHERE enrollment_id = 27;

SELECT '【增量结果3：ETL批次审计】批次1为首次全量装载，批次2为幂等重跑，批次3只处理转专业和成绩订正。'
       AS `本表分析内容`;
SELECT batch_id AS `批次`, extract_from AS `抽取起点`,
       extract_to AS `抽取终点`, status AS `状态`,
       dimension_rows AS `维度受影响行数`, fact_rows AS `事实受影响行数`
  FROM etl_batch
 ORDER BY batch_id DESC
 LIMIT 3;

