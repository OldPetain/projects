USE edu_dw;

DELIMITER $$

DROP PROCEDURE IF EXISTS sp_assert_stress$$
CREATE PROCEDURE sp_assert_stress()
BEGIN
    DECLARE v_source_count BIGINT;
    DECLARE v_fact_count BIGINT;
    DECLARE v_source_student_count BIGINT;
    DECLARE v_current_student_count BIGINT;
    DECLARE v_invalid_count BIGINT;

    SELECT COUNT(*) INTO v_source_count FROM edu_oltp.enrollment;
    SELECT COUNT(*) INTO v_fact_count FROM fact_academic_performance;

    IF v_source_count <> v_fact_count THEN
        SIGNAL SQLSTATE '45000'
          SET MESSAGE_TEXT = '压测失败：源成绩数与事实数不一致';
    END IF;

    SELECT COUNT(*) INTO v_source_student_count FROM edu_oltp.student;
    SELECT COUNT(*) INTO v_current_student_count
      FROM dim_student
     WHERE is_current = TRUE;

    IF v_source_student_count <> v_current_student_count THEN
        SIGNAL SQLSTATE '45000'
          SET MESSAGE_TEXT = '压测失败：源学生数与当前学生维度数不一致';
    END IF;

    SELECT COUNT(*) INTO v_invalid_count
      FROM fact_academic_performance f
      JOIN edu_oltp.enrollment e ON e.enrollment_id = f.enrollment_id
     WHERE ABS(f.total_score - ROUND(
               e.usual_score * 0.30
             + e.midterm_score * 0.20
             + e.final_score * 0.50, 2)) > 0.001;

    IF v_invalid_count <> 0 THEN
        SIGNAL SQLSTATE '45000'
          SET MESSAGE_TEXT = '压测失败：存在总评转换错误';
    END IF;

    SELECT COUNT(*) INTO v_invalid_count
      FROM fact_academic_performance
     WHERE is_pass <> (total_score >= 60)
        OR earned_credit <> IF(total_score >= 60, credit, 0);

    IF v_invalid_count <> 0 THEN
        SIGNAL SQLSTATE '45000'
          SET MESSAGE_TEXT = '压测失败：通过标记或获得学分错误';
    END IF;

    SELECT COUNT(*) INTO v_invalid_count
      FROM etl_batch
     WHERE status <> 'SUCCESS';

    IF v_invalid_count <> 0 THEN
        SIGNAL SQLSTATE '45000'
          SET MESSAGE_TEXT = '压测失败：存在未成功的ETL批次';
    END IF;
END$$

DELIMITER ;

CALL sp_assert_stress();
DROP PROCEDURE sp_assert_stress;

SELECT 'PASS: 大数据源/仓数量、学生维度、成绩转换和批次状态均通过验收'
       AS `压力测试验收结果`;

