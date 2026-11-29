<?php
include("../db.php");

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Content-Type: application/json");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { exit(0); }

$assignId    = $_POST['assign_id'] ?? '';
$note        = mysqli_real_escape_string($conn, $_POST['note'] ?? '');
$screenshotB64 = $_POST['screenshot'] ?? ''; // base64 data URL

if (!$assignId) {
    echo json_encode(["status" => "error", "message" => "Missing assign_id"]);
    exit();
}

// Save screenshot as file on server
$screenshotPath = '';
if ($screenshotB64) {
    $uploadDir = '../uploads/';
    if (!is_dir($uploadDir)) mkdir($uploadDir, 0755, true);
    // Strip data URL prefix
    $imgData = preg_replace('/^data:image\/\w+;base64,/', '', $screenshotB64);
    $imgData = base64_decode($imgData);
    $filename = 'proof_' . $assignId . '_' . time() . '.jpg';
    file_put_contents($uploadDir . $filename, $imgData);
    $screenshotPath = 'uploads/' . $filename;
}

$escaped_path = mysqli_real_escape_string($conn, $screenshotPath);

// Upsert into submissions table
$check = mysqli_query($conn, "SELECT id FROM submissions WHERE assign_id='$assignId'");
if (mysqli_num_rows($check) > 0) {
    $query = "UPDATE submissions SET note='$note', screenshot_path='$escaped_path', submitted_at=NOW() WHERE assign_id='$assignId'";
} else {
    $query = "INSERT INTO submissions (assign_id, note, screenshot_path, submitted_at) VALUES ('$assignId', '$note', '$escaped_path', NOW())";
}

if (mysqli_query($conn, $query)) {
    echo json_encode(["status" => "success", "path" => $screenshotPath]);
} else {
    echo json_encode(["status" => "fail", "error" => mysqli_error($conn)]);
}
?>