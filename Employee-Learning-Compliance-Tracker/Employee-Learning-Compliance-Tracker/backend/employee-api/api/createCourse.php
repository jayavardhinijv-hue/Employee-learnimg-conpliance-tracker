<?php
include("../db.php");

header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json");

$task        = $_POST['task']        ?? '';
$type        = $_POST['type']        ?? 'elearning';
$duration    = $_POST['duration']    ?? '';
$description = $_POST['description'] ?? '';

if (!$task) {
    echo json_encode(["status" => "error", "message" => "Course name required"]);
    exit();
}

// tasks table: id, empId, task, status
// We insert with empId=0 for admin-created courses (no specific employee)
$query = "INSERT INTO tasks (empId, task, status) VALUES (0, '$task', NULL)";

if (mysqli_query($conn, $query)) {
    echo json_encode(["status" => "success", "id" => mysqli_insert_id($conn)]);
} else {
    echo json_encode(["status" => "fail", "error" => mysqli_error($conn)]);
}
?>