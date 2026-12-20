
<?php

session_start();
header("Content-Type: application/json");

require_once "db.php";

// Check admin access for modifications
$method = $_SERVER["REQUEST_METHOD"];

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

// GET: Display all destinations
if ($method === "GET") {

    $stmt = $conn->query(
        "SELECT * FROM destinations ORDER BY id ASC"
    );

    echo json_encode([
        "success" => true,
        "destinations" => $stmt->fetchAll(PDO::FETCH_ASSOC)
    ]);

    exit;
}

// POST: Add destination
if ($method === "POST") {

    $data = json_decode(file_get_contents("php://input"), true);

    $name = trim($data["name"] ?? "");
    $country = trim($data["country"] ?? "Egypt");
    $category = trim($data["category"] ?? "");

    if ($name === "" || $category === "") {
        echo json_encode([
            "success" => false,
            "message" => "Name and category are required."
        ]);
        exit;
    }

    try {
        $stmt = $conn->prepare(
            "INSERT INTO destinations (name, country, category)
             VALUES (?, ?, ?)"
        );

        $stmt->execute([$name, $country, $category]);

        echo json_encode([
            "success" => true,
            "message" => "Destination added successfully."
        ]);

    } catch (PDOException $e) {
        echo json_encode([
            "success" => false,
            "message" => "Destination already exists or could not be added."
        ]);
    }

    exit;
}

// PUT: Edit destination
if ($method === "PUT") {

    $data = json_decode(file_get_contents("php://input"), true);

    $id = $data["id"] ?? 0;
    $name = trim($data["name"] ?? "");
    $country = trim($data["country"] ?? "");
    $category = trim($data["category"] ?? "");

    if (!$id || $name === "" || $country === "" || $category === "") {
        echo json_encode([
            "success" => false,
            "message" => "All fields are required."
        ]);
        exit;
    }

    $stmt = $conn->prepare(
        "UPDATE destinations
         SET name = ?, country = ?, category = ?
         WHERE id = ?"
    );

    $stmt->execute([$name, $country, $category, $id]);

    echo json_encode([
        "success" => true,
        "message" => "Destination updated successfully."
    ]);

    exit;
}

// DELETE: Delete destination
if ($method === "DELETE") {

    $data = json_decode(file_get_contents("php://input"), true);
    $id = $data["id"] ?? 0;

    $stmt = $conn->prepare(
        "DELETE FROM destinations WHERE id = ?"
    );

    $stmt->execute([$id]);

    echo json_encode([
        "success" => true,
        "message" => "Destination deleted successfully."
    ]);

    exit;
}

http_response_code(405);

echo json_encode([
    "success" => false,
    "message" => "Method not allowed."
]);

?>
