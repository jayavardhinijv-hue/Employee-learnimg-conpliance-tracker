<?php
include("../db.php");

header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json");

$empId    = $_POST['employee_id'] ?? '';
$taskId   = $_POST['task_id']     ?? '';
$deadline = $_POST['deadline']    ?? null;

if (!$empId || !$taskId) {
    echo json_encode(["status" => "error", "message" => "Missing data"]);
    exit();
}

// Block duplicate
$check = mysqli_query($conn, "SELECT id FROM task_assign WHERE employee_id='$empId' AND task_id='$taskId'");
if (mysqli_num_rows($check) > 0) {
    echo json_encode(["status" => "exists", "message" => "Course already assigned"]);
    exit();
}

$deadlineVal = $deadline ? "'$deadline'" : "NULL";
$query = "INSERT INTO task_assign (employee_id, task_id, deadline, status)
          VALUES ('$empId', '$taskId', $deadlineVal, 'assigned')";

if (mysqli_query($conn, $query)) {
    echo json_encode(["status" => "success"]);
} else {
    echo json_encode(["status" => "fail", "error" => mysqli_error($conn)]);
}
?>