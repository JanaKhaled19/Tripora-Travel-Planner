
const listEl = document.getElementById("trips-list");

// City images
const images = {
    "Cairo": "images/cairo (6).jpg",
    "Luxor": "images/luxor (8).jpg",
    "Sharm El Sheikh": "images/sharm.jpg",
    "Alexandria": "images/alex (5).jpg",
    "Aswan": "images/aswan (2).jpg",
    "Siwa": "images/siwa.jpg",
    "Dahab": "images/dahab.jpeg"
};

const defaultImage = "images/cairo (6).jpg";

const fmt = (n) => Number(n).toLocaleString("en-US") + " EGP";

// Calculate trip cost
const priceFactor = {
    "Cairo": 1,
    "Luxor": 0.9,
    "Aswan": 0.9,
    "Alexandria": 1,
    "Sharm El Sheikh": 1.4,
    "Dahab": 1.1,
    "Siwa": 1
};

function calculateTotal(trip) {
    const factor = priceFactor[trip.destination] || 1;
    const days = Number(trip.days);

    return Math.round(
        (600 + 300 + 250 + 250) * days * factor
    );
}

// Get trips from database
async function getTrips() {
    try {
        const response = await fetch("backend/trips.php");
        const result = await response.json();

        if (!result.success) {
            if (response.status === 401) {
                alert("Please login first.");
                window.location.href = "login.html";
                return [];
            }

            throw new Error(result.message);
        }

        return result.trips;

    } catch (error) {
        console.error(error);
        listEl.innerHTML = "<p>Could not load your trips. Please try again.</p>";
        return null;
    }
}

// Display trips
async function render() {
    const trips = await getTrips();

    if (trips === null) return;

    if (trips.length === 0) {
        listEl.innerHTML = "<p>No trips yet. Plan your first trip!</p>";
        return;
    }

    listEl.innerHTML = trips
        .map((t) => `
        <div class="trip-card">
            <img src="${images[t.destination] || defaultImage}"
                 alt="${t.destination}" loading="lazy">

            <div class="trip-info">
                <h2>${t.destination} Trip</h2>
                <p>Destination: ${t.destination}, Egypt</p>
                <p>Duration: ${t.days} ${Number(t.days) === 1 ? "Day" : "Days"}</p>
                <p>Estimated Cost: ${fmt(calculateTotal(t))}</p>

                <div class="trip-actions">
                    <a href="itinerary.html" class="view-btn"
                       data-id="${t.id}">View Details</a>

                    <a href="planner.html">Edit</a>

                    <button type="button" class="delete-btn"
                            data-id="${t.id}">Delete</button>
                </div>
            </div>
        </div>
    `)
    .join("");
}

// View Details and Delete
listEl.addEventListener("click", async (e) => {

    // View Details
    if (e.target.classList.contains("view-btn")) {
        e.preventDefault();

        const trips = await getTrips();
        if (!trips) return;

        const trip = trips.find(
            t => Number(t.id) === Number(e.target.dataset.id)
        );

        if (!trip) return;

        const interests = Array.isArray(trip.interests)
            ? trip.interests
            : (trip.interests || "").split(",").map(i => i.trim()).filter(Boolean);

        localStorage.setItem("currentPlan", JSON.stringify({
            destination: trip.destination,
            budget: Number(trip.budget),
            days: Number(trip.days),
            interests: interests
        }));

        window.location.href = "itinerary.html";
    }

    // Delete
    if (e.target.classList.contains("delete-btn")) {

        if (!confirm("Delete this trip?")) return;

        try {
            const response = await fetch("backend/trips.php", {
                method: "DELETE",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    id: e.target.dataset.id
                })
            });

            const result = await response.json();

            if (result.success) {
                render();
            } else {
                alert(result.message);
            }

        } catch (error) {
            console.error(error);
            alert("Could not delete this trip.");
        }
    }
});

// Load trips
render();
