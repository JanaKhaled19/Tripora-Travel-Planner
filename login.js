
const form = document.querySelector("form");

form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = form.querySelector("[name='email']").value.trim();
    const password = form.querySelector("[name='password']").value;

  // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
        alert("Please enter a valid email address.");
        return;
    }

  // Validate password
    if (password === "") {
        alert("Please enter your password.");
        return;
    }

    try {
        const response = await fetch("backend/auth.php?action=login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email: email,
                password: password
            })
        });

        const result = await response.json();

        if (!result.success) {
            alert(result.message);
            return;
        }

        localStorage.setItem("currentUser", JSON.stringify(result.user));

        if (result.user.role === "admin") {
            window.location.href = "admin.html";
        } else {
            window.location.href = "index.html";
        }

    } catch (error) {
        console.error(error);
        alert("Something went wrong. Please try again.");
    }
});
