USE edu_oltp;

DELIMITER $$

DROP PROCEDURE IF EXISTS sp_generate_stress_data$$
CREATE PROCEDURE sp_generate_stress_data(IN p_target_fact_count BIGINT)
BEGIN
    DECLARE v_existing_fact_count BIGINT;
    DECLARE v_additional_fact_count BIGINT;
    DECLARE v_student_count BIGINT;

    SELECT COUNT(*) INTO v_existing_fact_count FROM enrollment;

    IF p_target_fact_count < v_existing_fact_count THEN
        SIGNAL SQLSTATE '45000'
          SET MESSAGE_TEXT = '目标事实数不能小于当前源成绩数';
    END IF;

    IF p_target_fact_count > 1000000 THEN
        SIGNAL SQLSTATE '45000'
          SET MESSAGE_TEXT = '本压测生成器最多支持1000000条事实';
    END IF;

    SET v_additional_fact_count = p_target_fact_count - v_existing_fact_count;
    SET v_student_count = CEIL(v_additional_fact_count / 8);

    DROP TABLE IF EXISTS stress_number;
    DROP TABLE IF EXISTS stress_digit;

    CREATE TABLE stress_digit (
        digit TINYINT PRIMARY KEY
    ) ENGINE=MEMORY;

    INSERT INTO stress_digit VALUES
      (0), (1), (2), (3), (4), (5), (6), (7), (8), (9);

    CREATE TABLE stress_number (
        n INT PRIMARY KEY
    ) ENGINE=InnoDB;

    INSERT INTO stress_number (n)
    SELECT d0.digit
         + d1.digit * 10
         + d2.digit * 100
         + d3.digit * 1000
         + d4.digit * 10000
         + d5.digit * 100000 AS n
      FROM stress_digit d0
      CROSS JOIN stress_digit d1
      CROSS JOIN stress_digit d2
      CROSS JOIN stress_digit d3
      CROSS JOIN stress_digit d4
      CROSS JOIN stress_digit d5
     WHERE d0.digit
         + d1.digit * 10
         + d2.digit * 100
         + d3.digit * 1000
         + d4.digit * 10000
         + d5.digit * 100000 < v_additional_fact_count;

    INSERT INTO student (
        student_id, student_no, student_name, gender, birth_date,
        admission_date, class_id, student_status, updated_at
    )
    SELECT 1000000 + n,
           CONCAT('P', LPAD(n, 10, '0')),
           CONCAT('压测学生', LPAD(n, 6, '0')),
           IF(MOD(n, 2) = 0, '男', '女'),
           DATE_ADD('2004-01-01', INTERVAL MOD(n, 730) DAY),
           '2023-09-01',
           CASE MOD(n, 3)
             WHEN 0 THEN 101
             WHEN 1 THEN 102
             ELSE 301
           END,
           '在读',
           NOW(6)
      FROM stress_number
     WHERE n < v_student_count;

    INSERT INTO enrollment (
        enrollment_id, offering_id, student_id,
        usual_score, midterm_score, final_score,
        attendance_rate, evaluation_score, attempt_no, updated_at
    )
    SELECT 1000000 + n,
           1001 + MOD(n, 8),
           1000000 + FLOOR(n / 8),
           55 + MOD(n * 7, 46),
           50 + MOD(n * 11, 51),
           45 + MOD(n * 13, 56),
           70 + MOD(n * 17, 31),
           1 + MOD(n, 41) / 10,
           IF(MOD(n, 20) = 0, 2, 1),
           NOW(6)
      FROM stress_number;

    DROP TABLE stress_number;
    DROP TABLE stress_digit;
END$$

DELIMITER ;

