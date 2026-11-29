<?php
include("../db.php");

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Content-Type: application/json");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { exit(0); }

$data   = json_decode(file_get_contents("php://input"), true);
$id     = $data['id']     ?? '';
$status = $data['status'] ?? '';

if (!$id || !$status) {
    echo json_encode(["status" => "error", "message" => "Missing data"]);
    exit();
}

$query = "UPDATE task_assign SET status='$status' WHERE id='$id'";

if (mysqli_query($conn, $query)) {
    echo json_encode(["status" => "success"]);
} else {
    echo json_encode(["status" => "fail", "error" => mysqli_error($conn)]);
}
?>