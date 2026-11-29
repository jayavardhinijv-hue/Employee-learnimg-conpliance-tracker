<?php
include("../db.php");

header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json");

// Get distinct courses from tasks table
// Show assigned employee names using task_assign
$sql = "
    SELECT
        t.id,
        t.task,
        CASE
            WHEN t.task LIKE '%Prompt%' THEN 'mandatory'
            ELSE 'elearning'
        END AS type,
        COUNT(DISTINCT ta.employee_id)                                   AS count,
        GROUP_CONCAT(DISTINCT e.name ORDER BY e.name SEPARATOR ', ')     AS employees
    FROM (
        SELECT DISTINCT task, MIN(id) AS id FROM tasks GROUP BY task
    ) t
    LEFT JOIN task_assign ta ON ta.task_id = t.id
    LEFT JOIN employees e    ON ta.employee_id = e.id
    GROUP BY t.id, t.task
";

$result = mysqli_query($conn, $sql);

$data = [];
while ($row = mysqli_fetch_assoc($result)) {
    $data[] = $row;
}

echo json_encode($data);
?>