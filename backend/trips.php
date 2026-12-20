
<?php

session_start();
header("Content-Type: application/json");

require_once "db.php";

// Check if user is logged in
if (!isset($_SESSION["user_id"])) {
    http_response_code(401);
    echo json_encode([
        "success" => false,
        "message" => "Please login first."
    ]);
    exit;
}

$userId = $_SESSION["user_id"];
$method = $_SERVER["REQUEST_METHOD"];

// GET: Display user's trips
if ($method === "GET") {

    $stmt = $conn->prepare(
        "SELECT * FROM trips WHERE user_id = ? ORDER BY id DESC"
    );

    $stmt->execute([$userId]);
    $trips = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        "success" => true,
        "trips" => $trips
    ]);

    exit;
}

// POST: Add a new trip
if ($method === "POST") {

    $data = json_decode(file_get_contents("php://input"), true);

    if (!is_array($data)) {
        echo json_encode([
            "success" => false,
            "message" => "Invalid request data."
        ]);
        exit;
    }

    $destination = trim($data["destination"] ?? "");
    $budget = $data["budget"] ?? "";
    $days = $data["days"] ?? "";
    $interests = $data["interests"] ?? [];

    // Check required fields
    if ($destination === "" || $budget === "" || $days === "") {
        echo json_encode([
            "success" => false,
            "message" => "Please fill in all required fields."
        ]);
        exit;
    }

    // Validate budget and days
    if (
        !is_numeric($budget) ||
        !is_numeric($days) ||
        $budget <= 0 ||
        !filter_var($days, FILTER_VALIDATE_INT) ||
        $days <= 0
    ) {
        echo json_encode([
            "success" => false,
            "message" => "Invalid budget or number of days."
        ]);
        exit;
    }

    // Validate interests
    if (!is_array($interests) || empty($interests)) {
        echo json_encode([
            "success" => false,
            "message" => "Please select at least one interest."
        ]);
        exit;
    }

    // Validate destination
    $check = $conn->prepare(
        "SELECT id FROM destinations WHERE name = ?"
    );

    $check->execute([$destination]);

    if (!$check->fetch()) {
        echo json_encode([
            "success" => false,
            "message" => "Invalid destination."
        ]);
        exit;
    }

    // Convert interests array to string
    $interests = implode(", ", $interests);

    // Insert trip
    $stmt = $conn->prepare(
        "INSERT INTO trips (user_id, destination, budget, days, interests)
         VALUES (?, ?, ?, ?, ?)"
    );

    $stmt->execute([
        $userId,
        $destination,
        $budget,
        $days,
        $interests
    ]);

    echo json_encode([
        "success" => true,
        "message" => "Trip saved successfully.",
        "trip_id" => $conn->lastInsertId()
    ]);

    exit;
}

// DELETE: Delete a trip
if ($method === "DELETE") {

    $data = json_decode(file_get_contents("php://input"), true);
    $tripId = $data["id"] ?? 0;

    if (!filter_var($tripId, FILTER_VALIDATE_INT) || $tripId <= 0) {
        echo json_encode([
            "success" => false,
            "message" => "Invalid trip ID."
        ]);
        exit;
    }

    $stmt = $conn->prepare(
        "DELETE FROM trips WHERE id = ? AND user_id = ?"
    );

    $stmt->execute([$tripId, $userId]);

    if ($stmt->rowCount() === 0) {
        echo json_encode([
            "success" => false,
            "message" => "Trip not found."
        ]);
        exit;
    }

    echo json_encode([
        "success" => true,
        "message" => "Trip deleted successfully."
    ]);

    exit;
}

// Unsupported method
http_response_code(405);

echo json_encode([
    "success" => false,
    "message" => "Method not allowed."
]);

?>
