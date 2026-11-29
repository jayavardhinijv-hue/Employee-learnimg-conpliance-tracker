<?php
include("../db.php");

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Content-Type: application/json");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { exit(0); }

$data    = json_decode(file_get_contents("php://input"), true);
$empEmail = mysqli_real_escape_string($conn, $data['empEmail'] ?? '');
$subject  = mysqli_real_escape_string($conn, $data['subject']  ?? '');
$body     = mysqli_real_escape_string($conn, $data['body']     ?? '');

if (!$empEmail || !$subject) {
    echo json_encode(["status" => "error", "message" => "Missing data"]);
    exit();
}

$query = "INSERT INTO notifications (emp_email, subject, body, sent_at)
          VALUES ('$empEmail', '$subject', '$body', NOW())";

if (mysqli_query($conn, $query)) {
    echo json_encode(["status" => "success", "id" => mysqli_insert_id($conn)]);
} else {
    echo json_encode(["status" => "fail", "error" => mysqli_error($conn)]);
}
?>