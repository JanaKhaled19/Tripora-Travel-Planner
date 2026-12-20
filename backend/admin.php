
<?php

session_start();
header("Content-Type: application/json");

require_once "db.php";

// Check admin access
if (!isset($_SESSION["user_id"]) || ($_SESSION["role"] ?? "") !== "admin") {
    http_response_code(403);

    echo json_encode([
        "success" => false,
        "message" => "Access denied. Admin only."
    ]);

    exit;
}

$method = $_SERVER["REQUEST_METHOD"];

// GET: Display all users and trips
if ($method === "GET") {

    $usersStmt = $conn->query(
        "SELECT id, full_name, email, role FROM users ORDER BY id DESC"
    );

    $tripsStmt = $conn->query(
        "SELECT trips.*, users.full_name, users.email
         FROM trips
         JOIN users ON trips.user_id = users.id
         ORDER BY trips.id DESC"
    );

    echo json_encode([
        "success" => true,
        "users" => $usersStmt->fetchAll(PDO::FETCH_ASSOC),
        "trips" => $tripsStmt->fetchAll(PDO::FETCH_ASSOC)
    ]);

    exit;
}

// DELETE: Delete a trip or a user
if ($method === "DELETE") {

    $data = json_decode(file_get_contents("php://input"), true);

    $id = $data["id"] ?? 0;
    $type = $data["type"] ?? "trip";

    if (!is_numeric($id) || $id <= 0) {
        echo json_encode([
            "success" => false,
            "message" => "Invalid ID."
        ]);
        exit;
    }

    if ($type === "user") {

        // Prevent deleting admin accounts
        $check = $conn->prepare(
            "SELECT id FROM users WHERE id = ? AND role = 'user'"
        );
        $check->execute([$id]);

        if (!$check->fetch()) {
            echo json_encode([
                "success" => false,
                "message" => "User not found or cannot be deleted."
            ]);
            exit;
        }

        // Delete user's trips first
        $deleteTrips = $conn->prepare(
            "DELETE FROM trips WHERE user_id = ?"
        );
        $deleteTrips->execute([$id]);

        // Delete user
        $deleteUser = $conn->prepare(
            "DELETE FROM users WHERE id = ? AND role = 'user'"
        );
        $deleteUser->execute([$id]);

        echo json_encode([
            "success" => true,
            "message" => "User deleted successfully."
        ]);

        exit;
    }

    if ($type === "trip") {

        $stmt = $conn->prepare(
            "DELETE FROM trips WHERE id = ?"
        );
        $stmt->execute([$id]);

        echo json_encode([
            "success" => true,
            "message" => "Trip deleted successfully."
        ]);

        exit;
    }

    echo json_encode([
        "success" => false,
        "message" => "Invalid delete type."
    ]);

    exit;
}


http_response_code(405);

echo json_encode([
    "success" => false,
    "message" => "Method not allowed."
]);

?>
