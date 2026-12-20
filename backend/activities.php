
<?php

session_start();
header("Content-Type: application/json");

require_once "db.php";

$method = $_SERVER["REQUEST_METHOD"];

// Admin access for modifications
if (in_array($method, ["POST", "PUT", "DELETE"])) {

    if (
        !isset($_SESSION["user_id"]) ||
        ($_SESSION["role"] ?? "") !== "admin"
    ) {
        http_response_code(403);

        echo json_encode([
            "success" => false,
            "message" => "Admin access required."
        ]);

        exit;
    }
}

// GET: Display all activities with destination names
if ($method === "GET") {

    $stmt = $conn->query(
        "SELECT activities.*, destinations.name AS destination
         FROM activities
         JOIN destinations
         ON activities.destination_id = destinations.id
         ORDER BY activities.id ASC"
    );

    echo json_encode([
        "success" => true,
        "activities" => $stmt->fetchAll(PDO::FETCH_ASSOC)
    ]);

    exit;
}

// POST: Add activity
if ($method === "POST") {

    $data = json_decode(file_get_contents("php://input"), true);

    $name = trim($data["name"] ?? "");
    $destinationId = $data["destination_id"] ?? 0;
    $cost = $data["cost"] ?? "";

    if (
        $name === "" ||
        !is_numeric($destinationId) ||
        $destinationId <= 0 ||
        !is_numeric($cost) ||
        $cost < 0
    ) {
        echo json_encode([
            "success" => false,
            "message" => "Please enter valid activity details."
        ]);
        exit;
    }

    $stmt = $conn->prepare(
        "INSERT INTO activities (name, destination_id, cost)
         VALUES (?, ?, ?)"
    );

    $stmt->execute([$name, $destinationId, $cost]);

    echo json_encode([
        "success" => true,
        "message" => "Activity added successfully."
    ]);

    exit;
}

// PUT: Edit activity
if ($method === "PUT") {

    $data = json_decode(file_get_contents("php://input"), true);

    $id = $data["id"] ?? 0;
    $name = trim($data["name"] ?? "");
    $destinationId = $data["destination_id"] ?? 0;
    $cost = $data["cost"] ?? "";

    if (
        !is_numeric($id) || $id <= 0 ||
        $name === "" ||
        !is_numeric($destinationId) || $destinationId <= 0 ||
        !is_numeric($cost) || $cost < 0
    ) {
        echo json_encode([
            "success" => false,
            "message" => "Please enter valid activity details."
        ]);
        exit;
    }

    $stmt = $conn->prepare(
        "UPDATE activities
         SET name = ?, destination_id = ?, cost = ?
         WHERE id = ?"
    );

    $stmt->execute([$name, $destinationId, $cost, $id]);

    echo json_encode([
        "success" => true,
        "message" => "Activity updated successfully."
    ]);

    exit;
}

// DELETE: Delete activity
if ($method === "DELETE") {

    $data = json_decode(file_get_contents("php://input"), true);
    $id = $data["id"] ?? 0;

    $stmt = $conn->prepare(
        "DELETE FROM activities WHERE id = ?"
    );

    $stmt->execute([$id]);

    echo json_encode([
        "success" => true,
        "message" => "Activity deleted successfully."
    ]);

    exit;
}

http_response_code(405);

echo json_encode([
    "success" => false,
    "message" => "Method not allowed."
]);

?>
