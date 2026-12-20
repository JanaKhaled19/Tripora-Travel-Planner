
<?php

session_start();
header("Content-Type: application/json");

require_once "db.php";

$action = $_GET["action"] ?? "";

$data = json_decode(file_get_contents("php://input"), true);

if ($action === "register") {

    $fullName = trim($data["full_name"] ?? "");
    $email = trim($data["email"] ?? "");
    $password = $data["password"] ?? "";

    if ($fullName === "" || $email === "" || $password === "") {
        echo json_encode([
            "success" => false,
            "message" => "All fields are required."
        ]);
        exit;
    }

    // Validate full name
    if (!preg_match("/^[a-zA-Z\x{0600}-\x{06FF}\s]{3,100}$/u", $fullName)) {
        echo json_encode([
            "success" => false,
            "message" => "Please enter a valid full name."
        ]);
        exit;
    }

    // Validate email
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        echo json_encode([
            "success" => false,
            "message" => "Please enter a valid email address."
        ]);
        exit;
    }

    // Validate password
    if (!preg_match("/^(?=.*[A-Za-z])(?=.*\d).{8,}$/", $password)) {
        echo json_encode([
            "success" => false,
            "message" => "Password must be at least 8 characters and contain a letter and a number."
        ]);
        exit;
    }

    $check = $conn->prepare("SELECT id FROM users WHERE email = ?");
    $check->execute([$email]);

    if ($check->fetch()) {
        echo json_encode([
            "success" => false,
            "message" => "Email already exists."
        ]);
        exit;
    }

    $hashedPassword = password_hash($password, PASSWORD_DEFAULT);

    $stmt = $conn->prepare(
        "INSERT INTO users (full_name, email, password, role)
         VALUES (?, ?, ?, 'user')"
    );

    $stmt->execute([$fullName, $email, $hashedPassword]);

    echo json_encode([
        "success" => true,
        "message" => "Registration successful."
    ]);

    exit;
}

if ($action === "login") {

    $email = trim($data["email"] ?? "");
    $password = $data["password"] ?? "";

    $stmt = $conn->prepare("SELECT * FROM users WHERE email = ?");
    $stmt->execute([$email]);

    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$user || !password_verify($password, $user["password"])) {
        echo json_encode([
            "success" => false,
            "message" => "Invalid email or password."
        ]);
        exit;
    }

    $_SESSION["user_id"] = $user["id"];
    $_SESSION["role"] = $user["role"];

    echo json_encode([
        "success" => true,
        "message" => "Login successful.",
        "user" => [
            "id" => $user["id"],
            "name" => $user["full_name"],
            "email" => $user["email"],
            "role" => $user["role"]
        ]
    ]);

    exit;
}

echo json_encode([
    "success" => false,
    "message" => "Invalid action."
]);

?>
