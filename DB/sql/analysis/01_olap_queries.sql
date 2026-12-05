USE edu_dw;

-- Q1 上钻（Roll-up）：班级 -> 专业 -> 学院 -> 全校。
SELECT '【Q1 上钻分析】按班级、专业、学院逐级汇总修读人次、平均分和通过率，最后一行为全校汇总。'
       AS `本表分析内容`;
SELECT
    CASE
      WHEN GROUPING(student_department_name) = 1 THEN '全部学院'
      ELSE student_department_name
    END AS 学院,
    CASE
      WHEN GROUPING(student_department_name) = 1 THEN '全部专业'
      WHEN GROUPING(major_name) = 1 THEN '学院小计'
      ELSE major_name
    END AS 专业,
    CASE
      WHEN GROUPING(student_department_name) = 1 THEN '全部班级'
      WHEN GROUPING(major_name) = 1 THEN '全部班级'
      WHEN GROUPING(class_name) = 1 THEN '专业小计'
      ELSE class_name
    END AS 班级,
    COUNT(*) AS 修读人次,
    ROUND(AVG(total_score), 2) AS 平均分,
    ROUND(100 * AVG(is_pass), 2) AS 通过率
FROM v_performance_detail
GROUP BY student_department_name, major_name, class_name WITH ROLLUP;

-- Q2 下钻（Drill-down）：学年 -> 学期 -> 课程。
SELECT '【Q2 下钻分析】从学年细化到学期和具体课程，观察不同时间层级的修读人次及平均分。'
       AS `本表分析内容`;
SELECT
    CASE WHEN GROUPING(academic_year) = 1 THEN '全部学年' ELSE academic_year END AS 学年,
    CASE
      WHEN GROUPING(academic_year) = 1 THEN '全部学期'
      WHEN GROUPING(term_code) = 1 THEN '学年小计'
      ELSE term_code
    END AS 学期,
    CASE
      WHEN GROUPING(term_code) = 1 THEN '全部课程'
      WHEN GROUPING(course_name) = 1 THEN '学期小计'
      ELSE course_name
    END AS 课程,
    COUNT(*) AS 修读人次,
    ROUND(AVG(total_score), 2) AS 平均分
FROM v_performance_detail
GROUP BY academic_year, term_code, course_name WITH ROLLUP;

-- Q3 切片（Slice）：固定 2024-2025-1 学期观察各课程。
SELECT '【Q3 切片分析】固定2024-2025-1学期，比较该学期各课程的修读人数、平均分、通过率和评教均分。'
       AS `本表分析内容`;
SELECT course_code AS 课程号, course_name AS 课程,
       COUNT(*) AS 修读人数,
       ROUND(AVG(total_score), 2) AS 平均分,
       ROUND(100 * AVG(is_pass), 2) AS 通过率,
       ROUND(AVG(evaluation_score), 2) AS 评教均分
FROM v_performance_detail
WHERE term_code = '2024-2025-1'
GROUP BY course_code, course_name
ORDER BY 平均分 DESC;

-- Q4 切块（Dice）：指定学院、课程类型、学期和成绩区间。
SELECT '【Q4 切块分析】筛选计算机学院、必修或选修课、两个指定学期且总评低于70分的学生课程记录。'
       AS `本表分析内容`;
SELECT student_no AS 学号, student_name AS 姓名, major_name AS 专业,
       course_name AS 课程, term_code AS 学期, total_score AS 总评,
       attendance_rate AS 出勤率
FROM v_performance_detail
WHERE student_department_code = 'CS'
  AND course_type IN ('必修', '选修')
  AND term_code IN ('2023-2024-2', '2024-2025-1')
  AND total_score < 70
ORDER BY student_no, term_code, total_score;

-- Q5 旋转（Pivot）：条件聚合把学期转为列。
SELECT '【Q5 旋转分析】将两个学期转换为横向列，比较每门课程在不同学期的平均分和修读人次。'
       AS `本表分析内容`;
SELECT course_name AS 课程,
       ROUND(AVG(CASE WHEN term_code = '2023-2024-2' THEN total_score END), 2)
         AS `2023-2024-2平均分`,
       ROUND(AVG(CASE WHEN term_code = '2024-2025-1' THEN total_score END), 2)
         AS `2024-2025-1平均分`,
       COUNT(CASE WHEN term_code = '2023-2024-2' THEN 1 END)
         AS `2023-2024-2人次`,
       COUNT(CASE WHEN term_code = '2024-2025-1' THEN 1 END)
         AS `2024-2025-1人次`
FROM v_performance_detail
GROUP BY course_name
ORDER BY course_name;

-- Q6 学业预警：只呈现有风险学生，并给出原因。
SELECT '【Q6 学业预警】列出高风险和中风险学生，展示不及格门数、平均分、出勤率、GPA及具体预警原因。'
       AS `本表分析内容`;
SELECT t.term_code AS 学期, s.student_no AS 学号, s.student_name AS 姓名,
       cl.class_name AS 班级, a.course_count AS 修读门数,
       a.failed_course_count AS 不及格门数, a.average_score AS 平均分,
       a.average_attendance AS 平均出勤率, a.gpa AS GPA,
       a.warning_level AS 预警等级, a.warning_reason AS 预警原因
FROM agg_student_term a
JOIN dim_student s ON s.student_key = a.student_key
JOIN dim_class cl ON cl.class_key = s.class_key
JOIN dim_term t ON t.term_key = a.term_key
WHERE a.warning_level <> '正常'
ORDER BY FIELD(a.warning_level, '高风险', '中风险'), t.term_code, s.student_no;

-- Q7 课程评估：融合成绩、通过率、出勤和学生评教。
SELECT '【Q7 课程评估】综合课程平均分、通过率、优秀率、出勤率和评教均分，给出优秀、正常或需关注结论。'
       AS `本表分析内容`;
SELECT t.term_code AS 学期, c.course_code AS 课程号, c.course_name AS 课程,
       te.teacher_name AS 教师, a.enrollment_count AS 修读人数,
       a.average_score AS 平均分, a.pass_rate AS 通过率,
       a.excellence_rate AS 优秀率, a.average_attendance AS 平均出勤率,
       a.average_evaluation AS 评教均分, a.evaluation_level AS 评估结论
FROM agg_course_term a
JOIN dim_course c ON c.course_key = a.course_key
JOIN dim_teacher te ON te.teacher_key = a.teacher_key
JOIN dim_term t ON t.term_key = a.term_key
ORDER BY t.term_code, a.average_evaluation DESC;

-- Q8 同学期、同专业内的学生平均分排名（窗口分析）。
SELECT '【Q8 窗口排名】按学期和专业分组，使用DENSE_RANK计算学生平均分的专业内排名。'
       AS `本表分析内容`;
WITH student_average AS (
    SELECT term_code, major_name, student_no, student_name,
           ROUND(AVG(total_score), 2) AS average_score
    FROM v_performance_detail
    GROUP BY term_code, major_name, student_no, student_name
)
SELECT term_code AS 学期, major_name AS 专业, student_no AS 学号,
       student_name AS 姓名, average_score AS 平均分,
       DENSE_RANK() OVER (
         PARTITION BY term_code, major_name ORDER BY average_score DESC
       ) AS 专业内排名
FROM student_average
ORDER BY term_code, major_name, 专业内排名;

