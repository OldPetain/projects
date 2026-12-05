USE edu_dw;

DELIMITER $$

DROP PROCEDURE IF EXISTS sp_assert_demo$$
CREATE PROCEDURE sp_assert_demo()
BEGIN
    DECLARE v_count BIGINT;
    DECLARE v_before BIGINT;
    DECLARE v_after BIGINT;

    SELECT COUNT(*) INTO v_count
      FROM etl_batch
     WHERE status = 'SUCCESS';
    IF v_count < 1 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = '验收失败：没有成功的 ETL 批次';
    END IF;

    SELECT COUNT(*) INTO v_count FROM fact_academic_performance;
    IF v_count <> 44 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = '验收失败：事实表应有 44 行';
    END IF;

    SELECT COUNT(*) INTO v_count
      FROM (
        SELECT student_id
          FROM dim_student
         GROUP BY student_id
        HAVING SUM(is_current) <> 1
      ) invalid_students;
    IF v_count <> 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = '验收失败：学生维度当前版本不唯一';
    END IF;

    SELECT COUNT(*) INTO v_count
      FROM (
        SELECT course_id
          FROM dim_course
         GROUP BY course_id
        HAVING SUM(is_current) <> 1
      ) invalid_courses;
    IF v_count <> 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = '验收失败：课程维度当前版本不唯一';
    END IF;

    SELECT COUNT(*) INTO v_count
      FROM fact_academic_performance f
      JOIN edu_oltp.enrollment e ON e.enrollment_id = f.enrollment_id
     WHERE ABS(f.total_score - ROUND(
               e.usual_score * 0.30 + e.midterm_score * 0.20 + e.final_score * 0.50,
               2)) > 0.001;
    IF v_count <> 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = '验收失败：总评转换公式不一致';
    END IF;

    SELECT COUNT(*) INTO v_count
      FROM fact_academic_performance
     WHERE is_pass <> (total_score >= 60)
        OR earned_credit <> IF(total_score >= 60, credit, 0);
    IF v_count <> 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = '验收失败：通过或学分派生字段不一致';
    END IF;

    SELECT COUNT(*) INTO v_count
      FROM agg_student_term
     WHERE warning_level = '高风险';
    IF v_count < 1 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = '验收失败：模拟数据未产生高风险预警';
    END IF;

    SELECT COUNT(*) INTO v_before FROM fact_academic_performance;
    CALL sp_run_academic_etl();
    SELECT COUNT(*) INTO v_after FROM fact_academic_performance;
    IF v_before <> v_after THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = '验收失败：ETL 重跑不幂等';
    END IF;
END$$

DELIMITER ;

CALL sp_assert_demo();
DROP PROCEDURE sp_assert_demo;

SELECT 'PASS: 模型、转换规则、预警结果与 ETL 幂等性均通过验收' AS acceptance_result;

