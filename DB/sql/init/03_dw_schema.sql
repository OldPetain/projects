USE edu_dw;

CREATE TABLE etl_batch (
    batch_id            BIGINT AUTO_INCREMENT PRIMARY KEY,
    pipeline_name       VARCHAR(80) NOT NULL,
    extract_from        DATETIME(6) NOT NULL,
    extract_to          DATETIME(6) NOT NULL,
    started_at          DATETIME(6) NOT NULL,
    finished_at         DATETIME(6),
    status              ENUM('RUNNING', 'SUCCESS', 'FAILED') NOT NULL,
    dimension_rows      INT NOT NULL DEFAULT 0,
    fact_rows           INT NOT NULL DEFAULT 0,
    error_message       VARCHAR(1000)
) ENGINE=InnoDB;

CREATE TABLE etl_watermark (
    pipeline_name       VARCHAR(80) PRIMARY KEY,
    last_success_at     DATETIME(6) NOT NULL,
    last_batch_id       BIGINT
) ENGINE=InnoDB;

INSERT INTO etl_watermark (pipeline_name, last_success_at, last_batch_id)
VALUES ('academic_performance', '1970-01-01 00:00:00.000000', NULL);

CREATE TABLE dim_date (
    date_key            INT PRIMARY KEY,
    full_date           DATE NOT NULL UNIQUE,
    day_of_month        TINYINT NOT NULL,
    day_of_week         TINYINT NOT NULL,
    day_name            VARCHAR(10) NOT NULL,
    week_of_year        TINYINT NOT NULL,
    month_no            TINYINT NOT NULL,
    month_name          VARCHAR(10) NOT NULL,
    quarter_no          TINYINT NOT NULL,
    year_no             SMALLINT NOT NULL,
    is_weekend          BOOLEAN NOT NULL
) ENGINE=InnoDB;

CREATE TABLE dim_department (
    department_key      INT AUTO_INCREMENT PRIMARY KEY,
    department_id       INT NOT NULL UNIQUE,
    department_code     VARCHAR(20) NOT NULL,
    department_name     VARCHAR(100) NOT NULL,
    source_updated_at   DATETIME(6) NOT NULL,
    load_batch_id       BIGINT NOT NULL,
    CONSTRAINT fk_department_batch
      FOREIGN KEY (load_batch_id) REFERENCES etl_batch(batch_id)
) ENGINE=InnoDB;

CREATE TABLE dim_major (
    major_key           INT AUTO_INCREMENT PRIMARY KEY,
    major_id            INT NOT NULL UNIQUE,
    major_code          VARCHAR(20) NOT NULL,
    major_name          VARCHAR(100) NOT NULL,
    department_key      INT NOT NULL,
    source_updated_at   DATETIME(6) NOT NULL,
    load_batch_id       BIGINT NOT NULL,
    CONSTRAINT fk_major_department_dim
      FOREIGN KEY (department_key) REFERENCES dim_department(department_key),
    CONSTRAINT fk_major_batch
      FOREIGN KEY (load_batch_id) REFERENCES etl_batch(batch_id)
) ENGINE=InnoDB;

CREATE TABLE dim_class (
    class_key           INT AUTO_INCREMENT PRIMARY KEY,
    class_id            INT NOT NULL UNIQUE,
    class_code          VARCHAR(30) NOT NULL,
    class_name          VARCHAR(100) NOT NULL,
    admission_year      SMALLINT NOT NULL,
    major_key           INT NOT NULL,
    source_updated_at   DATETIME(6) NOT NULL,
    load_batch_id       BIGINT NOT NULL,
    CONSTRAINT fk_class_major_dim
      FOREIGN KEY (major_key) REFERENCES dim_major(major_key),
    CONSTRAINT fk_class_batch
      FOREIGN KEY (load_batch_id) REFERENCES etl_batch(batch_id)
) ENGINE=InnoDB;

-- 学生、课程、教师为 SCD Type 2，保留属性变化历史。
CREATE TABLE dim_student (
    student_key         BIGINT AUTO_INCREMENT PRIMARY KEY,
    student_id          BIGINT NOT NULL,
    student_no          VARCHAR(20) NOT NULL,
    student_name        VARCHAR(80) NOT NULL,
    gender              VARCHAR(10) NOT NULL,
    birth_date          DATE NOT NULL,
    admission_date      DATE NOT NULL,
    class_key           INT NOT NULL,
    student_status      VARCHAR(20) NOT NULL,
    effective_from      DATETIME(6) NOT NULL,
    effective_to        DATETIME(6) NOT NULL,
    is_current          BOOLEAN NOT NULL,
    row_hash            CHAR(64) NOT NULL,
    source_updated_at   DATETIME(6) NOT NULL,
    load_batch_id       BIGINT NOT NULL,
    UNIQUE KEY uk_student_version (student_id, effective_from),
    KEY idx_student_current (student_id, is_current),
    CONSTRAINT fk_student_class_dim
      FOREIGN KEY (class_key) REFERENCES dim_class(class_key),
    CONSTRAINT fk_student_batch
      FOREIGN KEY (load_batch_id) REFERENCES etl_batch(batch_id)
) ENGINE=InnoDB;

CREATE TABLE dim_course (
    course_key          BIGINT AUTO_INCREMENT PRIMARY KEY,
    course_id           BIGINT NOT NULL,
    course_code         VARCHAR(20) NOT NULL,
    course_name         VARCHAR(120) NOT NULL,
    department_key      INT NOT NULL,
    course_type         VARCHAR(20) NOT NULL,
    credit              DECIMAL(3,1) NOT NULL,
    planned_hours       SMALLINT NOT NULL,
    effective_from      DATETIME(6) NOT NULL,
    effective_to        DATETIME(6) NOT NULL,
    is_current          BOOLEAN NOT NULL,
    row_hash            CHAR(64) NOT NULL,
    source_updated_at   DATETIME(6) NOT NULL,
    load_batch_id       BIGINT NOT NULL,
    UNIQUE KEY uk_course_version (course_id, effective_from),
    KEY idx_course_current (course_id, is_current),
    CONSTRAINT fk_course_department_dim
      FOREIGN KEY (department_key) REFERENCES dim_department(department_key),
    CONSTRAINT fk_course_batch
      FOREIGN KEY (load_batch_id) REFERENCES etl_batch(batch_id)
) ENGINE=InnoDB;

CREATE TABLE dim_teacher (
    teacher_key         BIGINT AUTO_INCREMENT PRIMARY KEY,
    teacher_id          BIGINT NOT NULL,
    teacher_no          VARCHAR(20) NOT NULL,
    teacher_name        VARCHAR(80) NOT NULL,
    title               VARCHAR(40) NOT NULL,
    department_key      INT NOT NULL,
    effective_from      DATETIME(6) NOT NULL,
    effective_to        DATETIME(6) NOT NULL,
    is_current          BOOLEAN NOT NULL,
    row_hash            CHAR(64) NOT NULL,
    source_updated_at   DATETIME(6) NOT NULL,
    load_batch_id       BIGINT NOT NULL,
    UNIQUE KEY uk_teacher_version (teacher_id, effective_from),
    KEY idx_teacher_current (teacher_id, is_current),
    CONSTRAINT fk_teacher_department_dim
      FOREIGN KEY (department_key) REFERENCES dim_department(department_key),
    CONSTRAINT fk_teacher_batch
      FOREIGN KEY (load_batch_id) REFERENCES etl_batch(batch_id)
) ENGINE=InnoDB;

CREATE TABLE dim_term (
    term_key            INT AUTO_INCREMENT PRIMARY KEY,
    term_id             INT NOT NULL UNIQUE,
    term_code           VARCHAR(20) NOT NULL,
    academic_year       VARCHAR(20) NOT NULL,
    term_no             TINYINT NOT NULL,
    term_name           VARCHAR(50) NOT NULL,
    start_date_key      INT NOT NULL,
    end_date_key        INT NOT NULL,
    source_updated_at   DATETIME(6) NOT NULL,
    load_batch_id       BIGINT NOT NULL,
    CONSTRAINT fk_term_start_date
      FOREIGN KEY (start_date_key) REFERENCES dim_date(date_key),
    CONSTRAINT fk_term_end_date
      FOREIGN KEY (end_date_key) REFERENCES dim_date(date_key),
    CONSTRAINT fk_term_batch
      FOREIGN KEY (load_batch_id) REFERENCES etl_batch(batch_id)
) ENGINE=InnoDB;

-- 粒度：一名学生在一次开课中的一次最终成绩记录。
CREATE TABLE fact_academic_performance (
    performance_key     BIGINT AUTO_INCREMENT PRIMARY KEY,
    enrollment_id       BIGINT NOT NULL UNIQUE,
    offering_id         BIGINT NOT NULL,
    student_key         BIGINT NOT NULL,
    course_key          BIGINT NOT NULL,
    teacher_key         BIGINT NOT NULL,
    term_key            INT NOT NULL,
    usual_score         DECIMAL(5,2) NOT NULL,
    midterm_score       DECIMAL(5,2) NOT NULL,
    final_score         DECIMAL(5,2) NOT NULL,
    total_score         DECIMAL(5,2) NOT NULL,
    grade_point         DECIMAL(3,1) NOT NULL,
    letter_grade        VARCHAR(2) NOT NULL,
    attendance_rate     DECIMAL(5,2) NOT NULL,
    evaluation_score    DECIMAL(3,2),
    credit              DECIMAL(3,1) NOT NULL,
    earned_credit       DECIMAL(3,1) NOT NULL,
    is_pass             BOOLEAN NOT NULL,
    is_retake           BOOLEAN NOT NULL,
    source_updated_at   DATETIME(6) NOT NULL,
    load_batch_id       BIGINT NOT NULL,
    KEY idx_fact_term_course (term_key, course_key),
    KEY idx_fact_student_term (student_key, term_key),
    CONSTRAINT fk_fact_student
      FOREIGN KEY (student_key) REFERENCES dim_student(student_key),
    CONSTRAINT fk_fact_course
      FOREIGN KEY (course_key) REFERENCES dim_course(course_key),
    CONSTRAINT fk_fact_teacher
      FOREIGN KEY (teacher_key) REFERENCES dim_teacher(teacher_key),
    CONSTRAINT fk_fact_term
      FOREIGN KEY (term_key) REFERENCES dim_term(term_key),
    CONSTRAINT fk_fact_batch
      FOREIGN KEY (load_batch_id) REFERENCES etl_batch(batch_id)
) ENGINE=InnoDB;

CREATE TABLE agg_student_term (
    student_key         BIGINT NOT NULL,
    term_key            INT NOT NULL,
    course_count        INT NOT NULL,
    failed_course_count INT NOT NULL,
    average_score       DECIMAL(5,2) NOT NULL,
    average_attendance  DECIMAL(5,2) NOT NULL,
    attempted_credit    DECIMAL(5,1) NOT NULL,
    earned_credit       DECIMAL(5,1) NOT NULL,
    gpa                 DECIMAL(3,2) NOT NULL,
    warning_level       ENUM('正常', '中风险', '高风险') NOT NULL,
    warning_reason      VARCHAR(255) NOT NULL,
    load_batch_id       BIGINT NOT NULL,
    PRIMARY KEY (student_key, term_key),
    CONSTRAINT fk_agg_student
      FOREIGN KEY (student_key) REFERENCES dim_student(student_key),
    CONSTRAINT fk_agg_student_term
      FOREIGN KEY (term_key) REFERENCES dim_term(term_key),
    CONSTRAINT fk_agg_student_batch
      FOREIGN KEY (load_batch_id) REFERENCES etl_batch(batch_id)
) ENGINE=InnoDB;

CREATE TABLE agg_course_term (
    course_key          BIGINT NOT NULL,
    teacher_key         BIGINT NOT NULL,
    term_key            INT NOT NULL,
    enrollment_count    INT NOT NULL,
    average_score       DECIMAL(5,2) NOT NULL,
    pass_rate           DECIMAL(5,2) NOT NULL,
    excellence_rate     DECIMAL(5,2) NOT NULL,
    average_attendance  DECIMAL(5,2) NOT NULL,
    evaluation_count    INT NOT NULL,
    average_evaluation  DECIMAL(3,2),
    evaluation_level    ENUM('优秀', '正常', '需关注') NOT NULL,
    load_batch_id       BIGINT NOT NULL,
    PRIMARY KEY (course_key, teacher_key, term_key),
    CONSTRAINT fk_agg_course
      FOREIGN KEY (course_key) REFERENCES dim_course(course_key),
    CONSTRAINT fk_agg_teacher
      FOREIGN KEY (teacher_key) REFERENCES dim_teacher(teacher_key),
    CONSTRAINT fk_agg_course_term
      FOREIGN KEY (term_key) REFERENCES dim_term(term_key),
    CONSTRAINT fk_agg_course_batch
      FOREIGN KEY (load_batch_id) REFERENCES etl_batch(batch_id)
) ENGINE=InnoDB;

-- 查询友好层：隐藏雪花连接细节。
CREATE VIEW v_performance_detail AS
SELECT
    f.performance_key,
    f.enrollment_id,
    f.offering_id,
    s.student_no,
    s.student_name,
    s.gender,
    cl.class_code,
    cl.class_name,
    m.major_code,
    m.major_name,
    sd.department_code AS student_department_code,
    sd.department_name AS student_department_name,
    c.course_code,
    c.course_name,
    c.course_type,
    cd.department_name AS course_department_name,
    te.teacher_no,
    te.teacher_name,
    te.title AS teacher_title,
    t.term_code,
    t.academic_year,
    t.term_no,
    f.usual_score,
    f.midterm_score,
    f.final_score,
    f.total_score,
    f.grade_point,
    f.letter_grade,
    f.attendance_rate,
    f.evaluation_score,
    f.credit,
    f.earned_credit,
    f.is_pass,
    f.is_retake
FROM fact_academic_performance f
JOIN dim_student s ON s.student_key = f.student_key
JOIN dim_class cl ON cl.class_key = s.class_key
JOIN dim_major m ON m.major_key = cl.major_key
JOIN dim_department sd ON sd.department_key = m.department_key
JOIN dim_course c ON c.course_key = f.course_key
JOIN dim_department cd ON cd.department_key = c.department_key
JOIN dim_teacher te ON te.teacher_key = f.teacher_key
JOIN dim_term t ON t.term_key = f.term_key;

