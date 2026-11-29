<?php
include("../db.php");

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Content-Type: application/json");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { exit(0); }

$data     = json_decode(file_get_contents("php://input"), true);
$taskId   = $data['taskId']   ?? '';
$deadline = $data['deadline'] ?? '';
$empIds   = $data['empIds']   ?? []; // array of employee ids to assign

if (!$taskId) {
    echo json_encode(["status"=>"error","message"=>"Missing taskId"]);
    exit();
}

// Update deadline for all existing assignments of this task
if ($deadline) {
    $dl = mysqli_real_escape_string($conn, $deadline);
    mysqli_query($conn, "UPDATE task_assign SET deadline='$dl' WHERE task_id='$taskId'");
}

// Assign to new employees (skip duplicates)
$added = 0;
foreach ($empIds as $empId) {
    $empId = (int)$empId;
    $check = mysqli_query($conn, "SELECT id FROM task_assign WHERE task_id='$taskId' AND employee_id='$empId'");
    if (mysqli_num_rows($check) === 0) {
        $dlVal = $deadline ? "'$deadline'" : "NULL";
        mysqli_query($conn, "INSERT INTO task_assign (task_id, employee_id, deadline, status) VALUES ('$taskId', '$empId', $dlVal, 'assigned')");
        $added++;
    }
}

echo json_encode(["status"=>"success", "assigned"=>$added]);
?>