
const form = document.getElementById("registerForm");

const password = document.getElementById("password");
const confirmPassword = document.getElementById("confirmPassword");

// Check if passwords match
function checkMatch() {
    if (confirmPassword.value !== password.value) {
        confirmPassword.setCustomValidity("Passwords do not match.");
    } else {
        confirmPassword.setCustomValidity("");
    }
}

password.addEventListener("input", checkMatch);
confirmPassword.addEventListener("input", checkMatch);

// Register new user
form.addEventListener("submit", async function(e) {
    e.preventDefault();

    const name = document.getElementById("fullname").value.trim();
    const email = document.getElementById("email").value.trim();
    const pass = password.value;

    // Validate full name
    const nameRegex = /^[a-zA-Z\u0600-\u06FF\s]{3,100}$/;

    if (!nameRegex.test(name)) {
        alert("Please enter a valid full name.");
        return;
    }

    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
        alert("Please enter a valid email address.");
        return;
    }

    // Validate password
    const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

    if (!passwordRegex.test(pass)) {
        alert("Password must be at least 8 characters and contain a letter and a number.");
        return;
    }

    try {
        const response = await fetch("backend/auth.php?action=register", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                full_name: name,
                email: email,
                password: pass
            })
        });

        const result = await response.json();

        if (result.success) {
            alert("Account created successfully!");
            window.location.href = "login.html";
        } else {
            alert(result.message);
        }

    } catch (error) {
        alert("Something went wrong. Please try again.");
        console.error(error);
    }
});
