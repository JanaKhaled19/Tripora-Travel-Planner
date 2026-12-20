// REGISTER FORM
const form = document.querySelector("form");

if (form) {
    form.addEventListener("submit", (e) => {
        e.preventDefault();

        const name = form.querySelector("[name='name']").value.trim();
        const email = form.querySelector("[name='email']").value.trim();
        const password = form.querySelector("[name='password']").value;

        if (name.length < 3)
            return alert("Name must be at least 3 characters");

        if (!/^\S+@\S+\.\S+$/.test(email))
            return alert("Invalid email");

        if (password.length < 6)
            return alert("Password must be at least 6 characters");

        const users = JSON.parse(localStorage.getItem("users")) || [];

        if (users.some((u) => u.email === email))
            return alert("Email already registered");

        users.push({ name, email, password });

        localStorage.setItem("users", JSON.stringify(users));

        window.location.href = "login.html";
    });
}

// MOBILE NAVIGATION
const menuToggle = document.querySelector(".menu-toggle");
const navbar = document.querySelector(".navbar");

if (menuToggle && navbar) {
    menuToggle.addEventListener("click", () => {

        navbar.classList.toggle("active");

        const isOpen = navbar.classList.contains("active");

        menuToggle.textContent = isOpen ? "✕" : "☰";
        menuToggle.setAttribute("aria-expanded", isOpen);

    });
}
