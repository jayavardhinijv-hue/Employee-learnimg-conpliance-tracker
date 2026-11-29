<?php
include("../db.php");

header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json");

$email = $_GET['email'] ?? '';
if (!$email) { echo json_encode([]); exit(); }

$email  = mysqli_real_escape_string($conn, $email);

// Return ALL notifications (read + unread), frontend shows badge only for unread
$result = mysqli_query($conn, "
    SELECT id, emp_email AS empEmail, subject, body, is_read AS isRead,
           DATE_FORMAT(sent_at, '%Y-%m-%d') AS sentAt
    FROM notifications
    WHERE emp_email = '$email'
    ORDER BY sent_at DESC
");

$data = [];
while ($row = mysqli_fetch_assoc($result)) {
    $row['isRead'] = (bool)$row['isRead'];
    $data[] = $row;
}
echo json_encode($data);
?>