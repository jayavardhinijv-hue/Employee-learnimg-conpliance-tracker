<?php
include("../db.php");

header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json");

// DISTINCT to avoid duplicate employees
$result = mysqli_query($conn, "SELECT DISTINCT id, name, email, department FROM employees ORDER BY id");

$data = [];
while ($row = mysqli_fetch_assoc($result)) {
    $data[] = $row;
}

echo json_encode($data);
?>