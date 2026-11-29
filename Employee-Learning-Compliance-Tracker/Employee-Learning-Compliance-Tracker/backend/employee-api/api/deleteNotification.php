<?php
include("../db.php");

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: *");
header("Content-Type: application/json");

$data = json_decode(file_get_contents("php://input"), true);
$id   = $data['id'] ?? '';

if (!$id) { echo json_encode(["status"=>"error"]); exit(); }

mysqli_query($conn, "DELETE FROM notifications WHERE id='$id'");
echo json_encode(["status" => "success"]);
?>