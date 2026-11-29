<?php
include("../db.php");

header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json");

$result = mysqli_query($conn, "
    SELECT id, assign_id AS assignId, note, screenshot_path AS screenshotPath,
           DATE_FORMAT(submitted_at, '%Y-%m-%d') AS submittedAt
    FROM submissions
");

$data = [];
while ($row = mysqli_fetch_assoc($result)) {
    // Build full URL for screenshot
    if ($row['screenshotPath']) {
        $row['screenshotUrl'] = 'http://localhost/employee-api/' . $row['screenshotPath'];
    } else {
        $row['screenshotUrl'] = null;
    }
    $data[] = $row;
}

echo json_encode($data);
?>