
console.log("planner.js works");

const form = document.getElementById("tripForm");
const errorEl = document.getElementById("form-error");

// Load destinations from MySQL
async function loadDestinations() {
    const destinationSelect = form.elements.destination;

    try {
        const response = await fetch("backend/destinations.php");
        const result = await response.json();

        if (!result.success) {
            throw new Error(result.message);
        }

        // Keep the first placeholder option
        destinationSelect.innerHTML = "";

        const placeholder = document.createElement("option");
        placeholder.value = "";
        placeholder.textContent = "Select a destination";
        placeholder.disabled = true;
        placeholder.selected = true;

        destinationSelect.appendChild(placeholder);

        result.destinations.forEach(destination => {
            const option = document.createElement("option");

            option.value = destination.name;
            option.textContent = destination.name;

            destinationSelect.appendChild(option);
        });

    } catch (error) {
        console.error(error);
        errorEl.textContent = "Could not load destinations.";
    }
}

loadDestinations();

// Submit trip
form.addEventListener("submit", async (e) => {
    e.preventDefault();
    errorEl.textContent = "";

    const destination = form.destination.value;
    const budget = Number(form.budget.value);
    const days = Number(form.days.value);

  // Validate budget
    if (!Number.isFinite(budget) || budget <= 0) {
        errorEl.textContent = "Please enter a valid budget greater than zero.";
        return;
    }

// Validate days
    if (!Number.isInteger(days) || days <= 0) {
        errorEl.textContent = "Please enter a valid number of days.";
        return;
    }

    const interests = [...form.querySelectorAll("input[name='interests']:checked")]
        .map((i) => i.value);

    if (!destination) {
        errorEl.textContent = "Please choose a destination";
        return;
    }

    if (interests.length === 0) {
        errorEl.textContent = "Please choose at least one interest";
        return;
    }

    try {
        const response = await fetch("backend/trips.php", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                destination,
                budget,
                days,
                interests
            })
        });

        const result = await response.json();

        if (!result.success) {
            errorEl.textContent = result.message;
            return;
        }

        localStorage.setItem(
            "currentPlan",
            JSON.stringify({ destination, budget, days, interests })
        );

        window.location.href = "itinerary.html";

    } catch (error) {
        console.error(error);
        errorEl.textContent = "Something went wrong. Please try again.";
    }
});
