
const currentUser = JSON.parse(localStorage.getItem("currentUser"));

if (!currentUser || currentUser.role !== "admin") {
    window.location.href = "login.html";
}

const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) =>
        ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[c])
    );

const fmt = (n) => Number(n).toLocaleString("en-US") + " EGP";

function ask(message, defaultValue = "") {
    const v = prompt(message, defaultValue);
    return v === null ? "" : v.trim();
}

let adminData = {
    users: [],
    trips: [],
    destinations: [],
    activities: []
};

// Send requests to PHP
async function apiRequest(url, method = "GET", data = null) {
    const options = { method };

    if (data !== null) {
        options.headers = {
            "Content-Type": "application/json"
        };
        options.body = JSON.stringify(data);
    }

    const response = await fetch(url, options);
    const result = await response.json();

    if (!response.ok || !result.success) {
        throw new Error(result.message || "Request failed.");
    }

    return result;
}

// Load all data from MySQL
async function loadAdminData() {
    try {
        const [admin, destinations, activities] = await Promise.all([
            apiRequest("backend/admin.php"),
            apiRequest("backend/destinations.php"),
            apiRequest("backend/activities.php")
        ]);

        adminData.users = admin.users || [];
        adminData.trips = admin.trips || [];
        adminData.destinations = destinations.destinations || [];
        adminData.activities = activities.activities || [];

        return true;

    } catch (error) {
        console.error(error);
        alert(error.message || "Could not load dashboard data.");
        return false;
    }
}

// Render destinations
function renderDestinations() {
    const body = document.getElementById("destinations-body");

    body.innerHTML = adminData.destinations.map((d, i) => `
        <tr>
            <td>${esc(d.name)}</td>
            <td>${esc(d.country)}</td>
            <td>${esc(d.category)}</td>
            <td>
                <button type="button" data-type="destination"
                    data-action="edit" data-index="${i}">Edit</button>
                <button type="button" data-type="destination"
                    data-action="delete" data-index="${i}">Delete</button>
            </td>
        </tr>
    `).join("");
}

// Render activities
function renderActivities() {
    const body = document.getElementById("activities-body");

    body.innerHTML = adminData.activities.map((a, i) => `
        <tr>
            <td>${esc(a.name)}</td>
            <td>${esc(a.destination)}</td>
            <td>${fmt(a.cost)}</td>
            <td>
                <button type="button" data-type="activity"
                    data-action="edit" data-index="${i}">Edit</button>
                <button type="button" data-type="activity"
                    data-action="delete" data-index="${i}">Delete</button>
            </td>
        </tr>
    `).join("");
}

// Render users
function renderUsers() {
    const users = adminData.users;
    const body = document.getElementById("users-body");

    if (users.length === 0) {
        body.innerHTML = `<tr><td colspan="4">No users yet</td></tr>`;
        return;
    }

    body.innerHTML = users.map((u, i) => `
        <tr>
            <td>${esc(u.full_name)}</td>
            <td>${esc(u.email)}</td>
            <td>${esc(u.role)}</td>
            <td>
                <button type="button" data-type="user"
                    data-action="view" data-index="${i}">View</button>
                ${u.role !== "admin" ? `
                    <button type="button" data-type="user"
                        data-action="delete" data-index="${i}">Delete</button>
                ` : ""}
            </td>
        </tr>
    `).join("");
}

// Render statistics
function renderStats() {
    document.getElementById("stat-destinations").textContent =
        adminData.destinations.length;

    document.getElementById("stat-users").textContent =
        adminData.users.length;

    document.getElementById("stat-trips").textContent =
        adminData.trips.length;

    document.getElementById("stat-activities").textContent =
        adminData.activities.length;
}

// Render everything
async function renderAll() {
    const loaded = await loadAdminData();

    if (!loaded) return;

    renderDestinations();
    renderActivities();
    renderUsers();
    renderStats();
}

// Add destination
document.getElementById("add-destination").addEventListener("click", async () => {
    const name = ask("Destination name:");
    if (!name) return;

    const country = ask("Country:", "Egypt");
    if (!country) return;

    const category = ask("Category:", "Historical");
    if (!category) return;

    try {
        const result = await apiRequest("backend/destinations.php", "POST", {
            name,
            country,
            category
        });

        alert(result.message);
        await renderAll();

    } catch (error) {
        alert(error.message);
    }
});

// Choose a destination for an activity
function chooseDestination(defaultId = "") {
    if (adminData.destinations.length === 0) {
        alert("Add a destination first.");
        return null;
    }

    const names = adminData.destinations
        .map(d => d.name)
        .join(", ");

    const answer = ask(
        "Enter destination name:\n" + names,
        adminData.destinations.find(d => String(d.id) === String(defaultId))?.name || ""
    );

    if (!answer) return null;

    const destination = adminData.destinations.find(
        d => d.name.toLowerCase() === answer.toLowerCase()
    );

    if (!destination) {
        alert("Destination not found. Please enter a name from the list.");
        return null;
    }

    return destination;
}

// Add activity
document.getElementById("add-activity").addEventListener("click", async () => {
    const name = ask("Activity name:");
    if (!name) return;

    const destination = chooseDestination();
    if (!destination) return;

    const costText = ask("Estimated cost (EGP):");
    if (costText === "" || !Number.isFinite(Number(costText)) || Number(costText) < 0) {
        alert("Please enter a valid cost.");
        return;
    }

    try {
        const result = await apiRequest("backend/activities.php", "POST", {
            name,
            destination_id: destination.id,
            cost: Number(costText)
        });

        alert(result.message);
        await renderAll();

    } catch (error) {
        alert(error.message);
    }
});

// Handle edit, delete and view
document.querySelector("main").addEventListener("click", async (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;

    const { type, action } = btn.dataset;
    const index = Number(btn.dataset.index);

    try {
        // Destinations
        if (type === "destination") {
            const d = adminData.destinations[index];
            if (!d) return;

            if (action === "delete") {
                if (!confirm("Delete this destination? Its activities will also be deleted.")) {
                    return;
                }

                const result = await apiRequest(
                    "backend/destinations.php",
                    "DELETE",
                    { id: d.id }
                );

                alert(result.message);
                await renderAll();
                return;
            }

            if (action === "edit") {
                const name = ask("Destination name:", d.name);
                if (!name) return;

                const country = ask("Country:", d.country);
                if (!country) return;

                const category = ask("Category:", d.category);
                if (!category) return;

                const result = await apiRequest(
                    "backend/destinations.php",
                    "PUT",
                    {
                        id: d.id,
                        name,
                        country,
                        category
                    }
                );

                alert(result.message);
                await renderAll();
                return;
            }
        }

        // Activities
        if (type === "activity") {
            const a = adminData.activities[index];
            if (!a) return;

            if (action === "delete") {
                if (!confirm("Delete this activity?")) return;

                const result = await apiRequest(
                    "backend/activities.php",
                    "DELETE",
                    { id: a.id }
                );

                alert(result.message);
                await renderAll();
                return;
            }

            if (action === "edit") {
                const name = ask("Activity name:", a.name);
                if (!name) return;

                const destination = chooseDestination(a.destination_id);
                if (!destination) return;

                const costText = ask("Estimated cost (EGP):", a.cost);

                if (
                    costText === "" ||
                    !Number.isFinite(Number(costText)) ||
                    Number(costText) < 0
                ) {
                    alert("Please enter a valid cost.");
                    return;
                }

                const result = await apiRequest(
                    "backend/activities.php",
                    "PUT",
                    {
                        id: a.id,
                        name,
                        destination_id: destination.id,
                        cost: Number(costText)
                    }
                );

                alert(result.message);
                await renderAll();
                return;
            }
        }

        // Users
        if (type === "user") {
            const user = adminData.users[index];
            if (!user) return;

            if (action === "view") {
                alert(
                    "Name: " + user.full_name +
                    "\nEmail: " + user.email +
                    "\nRole: " + user.role
                );
                return;
            }

            if (action === "delete") {
                if (!confirm("Delete this user?")) return;

                const result = await apiRequest(
                    "backend/admin.php",
                    "DELETE",
                    {
                        type: "user",
                        id: user.id
                    }
                );

                alert(result.message);
                await renderAll();
                return;
            }
        }

    } catch (error) {
        console.error(error);
        alert(error.message || "Something went wrong.");
    }
});

// Logout
document.getElementById("logout").addEventListener("click", () => {
    localStorage.removeItem("currentUser");
});

// Load dashboard
renderAll();
