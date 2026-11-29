<?php
include("../db.php");

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: *");
header("Content-Type: application/json");

$data  = json_decode(file_get_contents("php://input"), true);
$email = mysqli_real_escape_string($conn, $data['email'] ?? '');

if (!$email) { echo json_encode(["status"=>"error"]); exit(); }

mysqli_query($conn, "UPDATE notifications SET is_read=1 WHERE emp_email='$email'");
echo json_encode(["status" => "success"]);
?>