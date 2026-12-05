USE edu_dw;

DELIMITER $$

CREATE PROCEDURE sp_seed_date_dimension(IN p_start DATE, IN p_end DATE)
BEGIN
    DECLARE v_date DATE;
    SET v_date = p_start;

    WHILE v_date <= p_end DO
        INSERT IGNORE INTO dim_date (
            date_key, full_date, day_of_month, day_of_week, day_name,
            week_of_year, month_no, month_name, quarter_no, year_no, is_weekend
        ) VALUES (
            CAST(DATE_FORMAT(v_date, '%Y%m%d') AS UNSIGNED),
            v_date,
            DAY(v_date),
            WEEKDAY(v_date) + 1,
            ELT(WEEKDAY(v_date) + 1, '周一', '周二', '周三', '周四', '周五', '周六', '周日'),
            WEEK(v_date, 3),
            MONTH(v_date),
            CONCAT(MONTH(v_date), '月'),
            QUARTER(v_date),
            YEAR(v_date),
            WEEKDAY(v_date) >= 5
        );
        SET v_date = DATE_ADD(v_date, INTERVAL 1 DAY);
    END WHILE;
END$$

CREATE PROCEDURE sp_run_academic_etl()
main: BEGIN
    DECLARE v_pipeline VARCHAR(80) DEFAULT 'academic_performance';
    DECLARE v_extract_from DATETIME(6);
    DECLARE v_extract_to DATETIME(6);
    DECLARE v_batch_id BIGINT;
    DECLARE v_dimension_rows INT DEFAULT 0;
    DECLARE v_fact_rows INT DEFAULT 0;
    DECLARE v_error VARCHAR(1000);

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        GET DIAGNOSTICS CONDITION 1 v_error = MESSAGE_TEXT;
        ROLLBACK;
        IF v_batch_id IS NOT NULL THEN
            UPDATE etl_batch
               SET status = 'FAILED',
                   finished_at = NOW(6),
                   error_message = v_error
             WHERE batch_id = v_batch_id;
        END IF;
        RESIGNAL;
    END;

    SELECT last_success_at
      INTO v_extract_from
      FROM etl_watermark
     WHERE pipeline_name = v_pipeline;

    SET v_extract_to = NOW(6);

    INSERT INTO etl_batch (
        pipeline_name, extract_from, extract_to, started_at, status
    ) VALUES (
        v_pipeline, v_extract_from, v_extract_to, NOW(6), 'RUNNING'
    );
    SET v_batch_id = LAST_INSERT_ID();

    START TRANSACTION;

    -- 1. Type 1 组织维度。
    INSERT INTO dim_department (
        department_id, department_code, department_name,
        source_updated_at, load_batch_id
    )
    SELECT department_id, department_code, department_name,
           updated_at, v_batch_id
      FROM edu_oltp.department
     WHERE updated_at > v_extract_from
       AND updated_at <= v_extract_to
    ON DUPLICATE KEY UPDATE
        department_code = VALUES(department_code),
        department_name = VALUES(department_name),
        source_updated_at = VALUES(source_updated_at),
        load_batch_id = VALUES(load_batch_id);
    SET v_dimension_rows = v_dimension_rows + ROW_COUNT();

    INSERT INTO dim_major (
        major_id, major_code, major_name, department_key,
        source_updated_at, load_batch_id
    )
    SELECT m.major_id, m.major_code, m.major_name, d.department_key,
           m.updated_at, v_batch_id
      FROM edu_oltp.major m
      JOIN dim_department d ON d.department_id = m.department_id
     WHERE m.updated_at > v_extract_from
       AND m.updated_at <= v_extract_to
    ON DUPLICATE KEY UPDATE
        major_code = VALUES(major_code),
        major_name = VALUES(major_name),
        department_key = VALUES(department_key),
        source_updated_at = VALUES(source_updated_at),
        load_batch_id = VALUES(load_batch_id);
    SET v_dimension_rows = v_dimension_rows + ROW_COUNT();

    INSERT INTO dim_class (
        class_id, class_code, class_name, admission_year, major_key,
        source_updated_at, load_batch_id
    )
    SELECT c.class_id, c.class_code, c.class_name, c.admission_year,
           m.major_key, c.updated_at, v_batch_id
      FROM edu_oltp.class c
      JOIN dim_major m ON m.major_id = c.major_id
     WHERE c.updated_at > v_extract_from
       AND c.updated_at <= v_extract_to
    ON DUPLICATE KEY UPDATE
        class_code = VALUES(class_code),
        class_name = VALUES(class_name),
        admission_year = VALUES(admission_year),
        major_key = VALUES(major_key),
        source_updated_at = VALUES(source_updated_at),
        load_batch_id = VALUES(load_batch_id);
    SET v_dimension_rows = v_dimension_rows + ROW_COUNT();

    INSERT INTO dim_term (
        term_id, term_code, academic_year, term_no, term_name,
        start_date_key, end_date_key, source_updated_at, load_batch_id
    )
    SELECT t.term_id, t.term_code, t.academic_year, t.term_no, t.term_name,
           CAST(DATE_FORMAT(t.start_date, '%Y%m%d') AS UNSIGNED),
           CAST(DATE_FORMAT(t.end_date, '%Y%m%d') AS UNSIGNED),
           t.updated_at, v_batch_id
      FROM edu_oltp.academic_term t
     WHERE t.updated_at > v_extract_from
       AND t.updated_at <= v_extract_to
    ON DUPLICATE KEY UPDATE
        term_code = VALUES(term_code),
        academic_year = VALUES(academic_year),
        term_no = VALUES(term_no),
        term_name = VALUES(term_name),
        start_date_key = VALUES(start_date_key),
        end_date_key = VALUES(end_date_key),
        source_updated_at = VALUES(source_updated_at),
        load_batch_id = VALUES(load_batch_id);
    SET v_dimension_rows = v_dimension_rows + ROW_COUNT();

    -- 2. 学生维度 SCD2：先关闭发生变化的当前版本，再插入新版本。
    UPDATE dim_student d
    JOIN (
        SELECT s.student_id,
               SHA2(CONCAT_WS('|', s.student_no, s.student_name, s.gender,
                    DATE_FORMAT(s.birth_date, '%Y-%m-%d'),
                    DATE_FORMAT(s.admission_date, '%Y-%m-%d'),
                    c.class_key, s.student_status), 256) AS row_hash
          FROM edu_oltp.student s
          JOIN dim_class c ON c.class_id = s.class_id
         WHERE s.updated_at > v_extract_from
           AND s.updated_at <= v_extract_to
    ) src ON src.student_id = d.student_id
       SET d.effective_to = v_extract_to,
           d.is_current = FALSE
     WHERE d.is_current = TRUE
       AND d.row_hash <> src.row_hash;
    SET v_dimension_rows = v_dimension_rows + ROW_COUNT();

    INSERT INTO dim_student (
        student_id, student_no, student_name, gender, birth_date,
        admission_date, class_key, student_status, effective_from,
        effective_to, is_current, row_hash, source_updated_at, load_batch_id
    )
    SELECT src.student_id, src.student_no, src.student_name, src.gender,
           src.birth_date, src.admission_date, src.class_key, src.student_status,
           v_extract_to, '9999-12-31 23:59:59.999999', TRUE,
           src.row_hash, src.updated_at, v_batch_id
      FROM (
        SELECT s.student_id, s.student_no, s.student_name, s.gender,
               s.birth_date, s.admission_date, c.class_key, s.student_status,
               s.updated_at,
               SHA2(CONCAT_WS('|', s.student_no, s.student_name, s.gender,
                    DATE_FORMAT(s.birth_date, '%Y-%m-%d'),
                    DATE_FORMAT(s.admission_date, '%Y-%m-%d'),
                    c.class_key, s.student_status), 256) AS row_hash
          FROM edu_oltp.student s
          JOIN dim_class c ON c.class_id = s.class_id
         WHERE s.updated_at > v_extract_from
           AND s.updated_at <= v_extract_to
      ) src
      LEFT JOIN dim_student current_row
        ON current_row.student_id = src.student_id
       AND current_row.is_current = TRUE
     WHERE current_row.student_key IS NULL;
    SET v_dimension_rows = v_dimension_rows + ROW_COUNT();

    -- 3. 课程维度 SCD2。
    UPDATE dim_course d
    JOIN (
        SELECT c.course_id,
               SHA2(CONCAT_WS('|', c.course_code, c.course_name,
                    dep.department_key, c.course_type, c.credit, c.planned_hours), 256) AS row_hash
          FROM edu_oltp.course c
          JOIN dim_department dep ON dep.department_id = c.department_id
         WHERE c.updated_at > v_extract_from
           AND c.updated_at <= v_extract_to
    ) src ON src.course_id = d.course_id
       SET d.effective_to = v_extract_to,
           d.is_current = FALSE
     WHERE d.is_current = TRUE
       AND d.row_hash <> src.row_hash;
    SET v_dimension_rows = v_dimension_rows + ROW_COUNT();

    INSERT INTO dim_course (
        course_id, course_code, course_name, department_key, course_type,
        credit, planned_hours, effective_from, effective_to, is_current,
        row_hash, source_updated_at, load_batch_id
    )
    SELECT src.course_id, src.course_code, src.course_name, src.department_key,
           src.course_type, src.credit, src.planned_hours,
           v_extract_to, '9999-12-31 23:59:59.999999', TRUE,
           src.row_hash, src.updated_at, v_batch_id
      FROM (
        SELECT c.course_id, c.course_code, c.course_name,
               dep.department_key, c.course_type, c.credit, c.planned_hours,
               c.updated_at,
               SHA2(CONCAT_WS('|', c.course_code, c.course_name,
                    dep.department_key, c.course_type, c.credit, c.planned_hours), 256) AS row_hash
          FROM edu_oltp.course c
          JOIN dim_department dep ON dep.department_id = c.department_id
         WHERE c.updated_at > v_extract_from
           AND c.updated_at <= v_extract_to
      ) src
      LEFT JOIN dim_course current_row
        ON current_row.course_id = src.course_id
       AND current_row.is_current = TRUE
     WHERE current_row.course_key IS NULL;
    SET v_dimension_rows = v_dimension_rows + ROW_COUNT();

    -- 4. 教师维度 SCD2。
    UPDATE dim_teacher d
    JOIN (
        SELECT t.teacher_id,
               SHA2(CONCAT_WS('|', t.teacher_no, t.teacher_name, t.title,
                    dep.department_key), 256) AS row_hash
          FROM edu_oltp.teacher t
          JOIN dim_department dep ON dep.department_id = t.department_id
         WHERE t.updated_at > v_extract_from
           AND t.updated_at <= v_extract_to
    ) src ON src.teacher_id = d.teacher_id
       SET d.effective_to = v_extract_to,
           d.is_current = FALSE
     WHERE d.is_current = TRUE
       AND d.row_hash <> src.row_hash;
    SET v_dimension_rows = v_dimension_rows + ROW_COUNT();

    INSERT INTO dim_teacher (
        teacher_id, teacher_no, teacher_name, title, department_key,
        effective_from, effective_to, is_current, row_hash,
        source_updated_at, load_batch_id
    )
    SELECT src.teacher_id, src.teacher_no, src.teacher_name, src.title,
           src.department_key, v_extract_to, '9999-12-31 23:59:59.999999',
           TRUE, src.row_hash, src.updated_at, v_batch_id
      FROM (
        SELECT t.teacher_id, t.teacher_no, t.teacher_name, t.title,
               dep.department_key, t.updated_at,
               SHA2(CONCAT_WS('|', t.teacher_no, t.teacher_name, t.title,
                    dep.department_key), 256) AS row_hash
          FROM edu_oltp.teacher t
          JOIN dim_department dep ON dep.department_id = t.department_id
         WHERE t.updated_at > v_extract_from
           AND t.updated_at <= v_extract_to
      ) src
      LEFT JOIN dim_teacher current_row
        ON current_row.teacher_id = src.teacher_id
       AND current_row.is_current = TRUE
     WHERE current_row.teacher_key IS NULL;
    SET v_dimension_rows = v_dimension_rows + ROW_COUNT();

    -- 5. 增量装载事实。总评、绩点、等级、通过标记均在转换阶段产生。
    INSERT INTO fact_academic_performance (
        enrollment_id, offering_id, student_key, course_key, teacher_key,
        term_key, usual_score, midterm_score, final_score, total_score,
        grade_point, letter_grade, attendance_rate, evaluation_score,
        credit, earned_credit, is_pass, is_retake,
        source_updated_at, load_batch_id
    )
    SELECT x.enrollment_id, x.offering_id, x.student_key, x.course_key,
           x.teacher_key, x.term_key, x.usual_score, x.midterm_score,
           x.final_score, x.total_score,
           CASE
             WHEN x.total_score >= 90 THEN 4.0
             WHEN x.total_score >= 85 THEN 3.7
             WHEN x.total_score >= 82 THEN 3.3
             WHEN x.total_score >= 78 THEN 3.0
             WHEN x.total_score >= 75 THEN 2.7
             WHEN x.total_score >= 72 THEN 2.3
             WHEN x.total_score >= 68 THEN 2.0
             WHEN x.total_score >= 64 THEN 1.5
             WHEN x.total_score >= 60 THEN 1.0
             ELSE 0.0
           END,
           CASE
             WHEN x.total_score >= 90 THEN 'A'
             WHEN x.total_score >= 85 THEN 'A-'
             WHEN x.total_score >= 82 THEN 'B+'
             WHEN x.total_score >= 78 THEN 'B'
             WHEN x.total_score >= 75 THEN 'B-'
             WHEN x.total_score >= 72 THEN 'C+'
             WHEN x.total_score >= 68 THEN 'C'
             WHEN x.total_score >= 64 THEN 'C-'
             WHEN x.total_score >= 60 THEN 'D'
             ELSE 'F'
           END,
           x.attendance_rate, x.evaluation_score, x.credit,
           IF(x.total_score >= 60, x.credit, 0),
           x.total_score >= 60,
           x.attempt_no > 1,
           x.updated_at, v_batch_id
      FROM (
        SELECT e.enrollment_id, e.offering_id,
               s.student_key, c.course_key, te.teacher_key, tr.term_key,
               e.usual_score, e.midterm_score, e.final_score,
               ROUND(e.usual_score * 0.30 + e.midterm_score * 0.20 +
                     e.final_score * 0.50, 2) AS total_score,
               e.attendance_rate, e.evaluation_score, c.credit,
               e.attempt_no, e.updated_at
          FROM edu_oltp.enrollment e
          JOIN edu_oltp.course_offering o ON o.offering_id = e.offering_id
          JOIN dim_student s
            ON s.student_id = e.student_id AND s.is_current = TRUE
          JOIN dim_course c
            ON c.course_id = o.course_id AND c.is_current = TRUE
          JOIN dim_teacher te
            ON te.teacher_id = o.teacher_id AND te.is_current = TRUE
          JOIN dim_term tr ON tr.term_id = o.term_id
         WHERE (e.updated_at > v_extract_from OR o.updated_at > v_extract_from)
           AND e.updated_at <= v_extract_to
           AND o.updated_at <= v_extract_to
      ) x
    ON DUPLICATE KEY UPDATE
        offering_id = VALUES(offering_id),
        student_key = VALUES(student_key),
        course_key = VALUES(course_key),
        teacher_key = VALUES(teacher_key),
        term_key = VALUES(term_key),
        usual_score = VALUES(usual_score),
        midterm_score = VALUES(midterm_score),
        final_score = VALUES(final_score),
        total_score = VALUES(total_score),
        grade_point = VALUES(grade_point),
        letter_grade = VALUES(letter_grade),
        attendance_rate = VALUES(attendance_rate),
        evaluation_score = VALUES(evaluation_score),
        credit = VALUES(credit),
        earned_credit = VALUES(earned_credit),
        is_pass = VALUES(is_pass),
        is_retake = VALUES(is_retake),
        source_updated_at = VALUES(source_updated_at),
        load_batch_id = VALUES(load_batch_id);
    SET v_fact_rows = ROW_COUNT();

    -- 6. 数据集很小时全量刷新汇总；生产环境可按受影响学期分区刷新。
    DELETE FROM agg_student_term;
    INSERT INTO agg_student_term (
        student_key, term_key, course_count, failed_course_count,
        average_score, average_attendance, attempted_credit, earned_credit,
        gpa, warning_level, warning_reason, load_batch_id
    )
    SELECT a.student_key, a.term_key, a.course_count, a.failed_course_count,
           a.average_score, a.average_attendance, a.attempted_credit,
           a.earned_credit, a.gpa,
           CASE
             WHEN a.failed_course_count >= 2 OR a.average_score < 60 THEN '高风险'
             WHEN a.failed_course_count = 1 OR a.average_score < 70
                  OR a.average_attendance < 80 THEN '中风险'
             ELSE '正常'
           END,
           CASE
             WHEN a.failed_course_count >= 2 THEN CONCAT('不及格课程', a.failed_course_count, '门')
             WHEN a.average_score < 60 THEN '平均分低于60'
             WHEN a.failed_course_count = 1 THEN '存在1门不及格课程'
             WHEN a.average_score < 70 THEN '平均分低于70'
             WHEN a.average_attendance < 80 THEN '平均出勤率低于80%'
             ELSE '各项指标正常'
           END,
           v_batch_id
      FROM (
        SELECT student_key, term_key,
               COUNT(*) AS course_count,
               SUM(NOT is_pass) AS failed_course_count,
               ROUND(AVG(total_score), 2) AS average_score,
               ROUND(AVG(attendance_rate), 2) AS average_attendance,
               ROUND(SUM(credit), 1) AS attempted_credit,
               ROUND(SUM(earned_credit), 1) AS earned_credit,
               ROUND(SUM(grade_point * credit) / NULLIF(SUM(credit), 0), 2) AS gpa
          FROM fact_academic_performance
         GROUP BY student_key, term_key
      ) a;

    DELETE FROM agg_course_term;
    INSERT INTO agg_course_term (
        course_key, teacher_key, term_key, enrollment_count, average_score,
        pass_rate, excellence_rate, average_attendance, evaluation_count,
        average_evaluation, evaluation_level, load_batch_id
    )
    SELECT a.course_key, a.teacher_key, a.term_key, a.enrollment_count,
           a.average_score, a.pass_rate, a.excellence_rate,
           a.average_attendance, a.evaluation_count, a.average_evaluation,
           CASE
             WHEN a.average_evaluation >= 4.5 AND a.average_score >= 80 THEN '优秀'
             WHEN a.average_evaluation < 3.5 OR a.pass_rate < 60 THEN '需关注'
             ELSE '正常'
           END,
           v_batch_id
      FROM (
        SELECT course_key, teacher_key, term_key,
               COUNT(*) AS enrollment_count,
               ROUND(AVG(total_score), 2) AS average_score,
               ROUND(100 * AVG(is_pass), 2) AS pass_rate,
               ROUND(100 * AVG(total_score >= 85), 2) AS excellence_rate,
               ROUND(AVG(attendance_rate), 2) AS average_attendance,
               COUNT(evaluation_score) AS evaluation_count,
               ROUND(AVG(evaluation_score), 2) AS average_evaluation
          FROM fact_academic_performance
         GROUP BY course_key, teacher_key, term_key
      ) a;

    UPDATE etl_watermark
       SET last_success_at = v_extract_to,
           last_batch_id = v_batch_id
     WHERE pipeline_name = v_pipeline;

    UPDATE etl_batch
       SET status = 'SUCCESS',
           finished_at = NOW(6),
           dimension_rows = v_dimension_rows,
           fact_rows = v_fact_rows
     WHERE batch_id = v_batch_id;

    COMMIT;
END$$

DELIMITER ;

CALL sp_seed_date_dimension('2020-01-01', '2030-12-31');

