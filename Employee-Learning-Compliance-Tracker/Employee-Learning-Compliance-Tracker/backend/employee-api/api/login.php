<?php
include("../db.php");

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: *");
header("Content-Type: application/json");

$data  = json_decode(file_get_contents("php://input"), true);
$email = $data['email'] ?? '';

$query  = "SELECT * FROM employees WHERE email='$email'";
$result = mysqli_query($conn, $query);

if (mysqli_num_rows($result) > 0) {
    $user = mysqli_fetch_assoc($result);
    echo json_encode(["status" => "success", "user" => $user]);
} else {
    echo json_encode(["status" => "fail"]);
}
?>