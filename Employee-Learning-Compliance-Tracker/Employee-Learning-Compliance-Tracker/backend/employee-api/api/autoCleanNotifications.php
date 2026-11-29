<?php
include("../db.php");

header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json");

// Auto-delete notifications older than 7 days
$result = mysqli_query($conn, "
    DELETE FROM notifications 
    WHERE sent_at < DATE_SUB(NOW(), INTERVAL 7 DAY)
");

echo json_encode([
    "status"  => "success",
    "deleted" => mysqli_affected_rows($conn)
]);
?>