<?php
include("../db.php");

header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json");

// Use MIN(ta.id) to pick one row per employee+task combination
$sql = "
    SELECT
        MIN(ta.id)             AS id,
        ta.task_id             AS courseId,
        ta.employee_id         AS empId,
        ta.deadline,
        COALESCE(ta.status, 'assigned') AS status,
        t.task                 AS courseName,
        CASE
            WHEN t.task LIKE '%Prompt%' THEN 'mandatory'
            ELSE 'elearning'
        END                    AS courseType,
        e.name                 AS empName,
        e.email                AS empEmail,
        e.department
    FROM task_assign ta
    JOIN tasks t     ON ta.task_id     = t.id
    JOIN employees e ON ta.employee_id = e.id
    GROUP BY ta.employee_id, ta.task_id
";

$result = mysqli_query($conn, $sql);

$data = [];
while ($row = mysqli_fetch_assoc($result)) {
    $data[] = $row;
}

echo json_encode($data);
?>