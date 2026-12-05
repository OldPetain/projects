USE edu_oltp;

CREATE TABLE department (
    department_id       INT PRIMARY KEY,
    department_code     VARCHAR(20) NOT NULL UNIQUE,
    department_name     VARCHAR(100) NOT NULL,
    updated_at          DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
                        ON UPDATE CURRENT_TIMESTAMP(6)
) ENGINE=InnoDB;

CREATE TABLE major (
    major_id            INT PRIMARY KEY,
    major_code          VARCHAR(20) NOT NULL UNIQUE,
    major_name          VARCHAR(100) NOT NULL,
    department_id       INT NOT NULL,
    updated_at          DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
                        ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_major_department
      FOREIGN KEY (department_id) REFERENCES department(department_id)
) ENGINE=InnoDB;

CREATE TABLE class (
    class_id            INT PRIMARY KEY,
    class_code          VARCHAR(30) NOT NULL UNIQUE,
    class_name          VARCHAR(100) NOT NULL,
    major_id            INT NOT NULL,
    admission_year      SMALLINT NOT NULL,
    updated_at          DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
                        ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_class_major
      FOREIGN KEY (major_id) REFERENCES major(major_id)
) ENGINE=InnoDB;

CREATE TABLE student (
    student_id          BIGINT PRIMARY KEY,
    student_no          VARCHAR(20) NOT NULL UNIQUE,
    student_name        VARCHAR(80) NOT NULL,
    gender              ENUM('男', '女', '其他') NOT NULL,
    birth_date          DATE NOT NULL,
    admission_date      DATE NOT NULL,
    class_id            INT NOT NULL,
    student_status      ENUM('在读', '休学', '毕业', '退学') NOT NULL DEFAULT '在读',
    updated_at          DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
                        ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_student_class
      FOREIGN KEY (class_id) REFERENCES class(class_id)
) ENGINE=InnoDB;

CREATE TABLE teacher (
    teacher_id          BIGINT PRIMARY KEY,
    teacher_no          VARCHAR(20) NOT NULL UNIQUE,
    teacher_name        VARCHAR(80) NOT NULL,
    title               VARCHAR(40) NOT NULL,
    department_id       INT NOT NULL,
    updated_at          DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
                        ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_teacher_department
      FOREIGN KEY (department_id) REFERENCES department(department_id)
) ENGINE=InnoDB;

CREATE TABLE course (
    course_id           BIGINT PRIMARY KEY,
    course_code         VARCHAR(20) NOT NULL UNIQUE,
    course_name         VARCHAR(120) NOT NULL,
    department_id       INT NOT NULL,
    course_type         ENUM('必修', '选修', '通识') NOT NULL,
    credit              DECIMAL(3,1) NOT NULL,
    planned_hours       SMALLINT NOT NULL,
    updated_at          DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
                        ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT chk_course_credit CHECK (credit > 0),
    CONSTRAINT fk_course_department
      FOREIGN KEY (department_id) REFERENCES department(department_id)
) ENGINE=InnoDB;

CREATE TABLE academic_term (
    term_id             INT PRIMARY KEY,
    term_code           VARCHAR(20) NOT NULL UNIQUE,
    academic_year       VARCHAR(20) NOT NULL,
    term_no             TINYINT NOT NULL,
    term_name           VARCHAR(50) NOT NULL,
    start_date          DATE NOT NULL,
    end_date            DATE NOT NULL,
    updated_at          DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
                        ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT chk_term_no CHECK (term_no IN (1, 2, 3)),
    CONSTRAINT chk_term_dates CHECK (end_date >= start_date)
) ENGINE=InnoDB;

CREATE TABLE course_offering (
    offering_id         BIGINT PRIMARY KEY,
    course_id           BIGINT NOT NULL,
    teacher_id          BIGINT NOT NULL,
    term_id             INT NOT NULL,
    section_no          VARCHAR(20) NOT NULL,
    capacity            SMALLINT NOT NULL,
    updated_at          DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
                        ON UPDATE CURRENT_TIMESTAMP(6),
    UNIQUE KEY uk_offering (course_id, teacher_id, term_id, section_no),
    CONSTRAINT fk_offering_course
      FOREIGN KEY (course_id) REFERENCES course(course_id),
    CONSTRAINT fk_offering_teacher
      FOREIGN KEY (teacher_id) REFERENCES teacher(teacher_id),
    CONSTRAINT fk_offering_term
      FOREIGN KEY (term_id) REFERENCES academic_term(term_id)
) ENGINE=InnoDB;

CREATE TABLE enrollment (
    enrollment_id       BIGINT PRIMARY KEY,
    offering_id         BIGINT NOT NULL,
    student_id          BIGINT NOT NULL,
    usual_score         DECIMAL(5,2) NOT NULL,
    midterm_score       DECIMAL(5,2) NOT NULL,
    final_score         DECIMAL(5,2) NOT NULL,
    attendance_rate     DECIMAL(5,2) NOT NULL,
    evaluation_score    DECIMAL(3,2),
    attempt_no          TINYINT NOT NULL DEFAULT 1,
    updated_at          DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
                        ON UPDATE CURRENT_TIMESTAMP(6),
    UNIQUE KEY uk_enrollment (offering_id, student_id),
    CONSTRAINT chk_usual_score CHECK (usual_score BETWEEN 0 AND 100),
    CONSTRAINT chk_midterm_score CHECK (midterm_score BETWEEN 0 AND 100),
    CONSTRAINT chk_final_score CHECK (final_score BETWEEN 0 AND 100),
    CONSTRAINT chk_attendance CHECK (attendance_rate BETWEEN 0 AND 100),
    CONSTRAINT chk_evaluation CHECK (evaluation_score IS NULL OR evaluation_score BETWEEN 1 AND 5),
    CONSTRAINT chk_attempt CHECK (attempt_no >= 1),
    CONSTRAINT fk_enrollment_offering
      FOREIGN KEY (offering_id) REFERENCES course_offering(offering_id),
    CONSTRAINT fk_enrollment_student
      FOREIGN KEY (student_id) REFERENCES student(student_id)
) ENGINE=InnoDB;

CREATE INDEX idx_enrollment_updated ON enrollment(updated_at);
CREATE INDEX idx_offering_updated ON course_offering(updated_at);
CREATE INDEX idx_student_updated ON student(updated_at);

