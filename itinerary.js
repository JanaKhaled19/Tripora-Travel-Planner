
// price level per city (1 = normal)
const priceFactor = {
  "Cairo": 1,
  "Luxor": 0.9,
  "Aswan": 0.9,
  "Alexandria": 1,
  "Sharm El Sheikh": 1.4,
  "Dahab": 1.1,
  "Siwa": 1,
};

// Base cost per day (EGP)
const perDay = {
  acc: 600,
  food: 300,
  trans: 250
};

const fmt = (n) => Number(n).toLocaleString("en-US") + " EGP";

const plan = JSON.parse(localStorage.getItem("currentPlan"));

if (!plan) {
  alert("Please plan a trip first");
  window.location.href = "planner.html";
} else {
  loadItinerary();
}

async function loadItinerary() {
  const { destination, budget, days } = plan;

  try {
    // Get activities from MySQL
    const response = await fetch("backend/activities.php");
    const result = await response.json();

    if (!result.success) {
      throw new Error(result.message || "Could not load activities");
    }

    // Activities belonging to the selected city
    const cityActivities = result.activities.filter(
      activity => activity.destination === destination
    );

    // Costs
    const f = priceFactor[destination] || 1;

    const acc = Math.round(perDay.acc * days * f);
    const food = Math.round(perDay.food * days * f);
    const trans = Math.round(perDay.trans * days * f);

    // Select up to 3 activities per day
    let scheduledActivities = [];

    for (let i = 0; i < days * 3 && cityActivities.length > 0; i++) {
      scheduledActivities.push(
        cityActivities[i % cityActivities.length]
      );
    }

    const act = scheduledActivities.reduce(
      (sum, activity) => sum + Number(activity.cost),
      0
    );

    const total = acc + food + trans + act;
    const remaining = budget - total;

    // Summary
    document.getElementById("s-destination").textContent =
      destination + ", Egypt";

    document.getElementById("s-days").textContent =
      days + (days === 1 ? " Day" : " Days");

    document.getElementById("s-budget").textContent = fmt(budget);
    document.getElementById("s-cost").textContent = fmt(total);

    // Cost breakdown
    document.getElementById("c-acc").textContent = fmt(acc);
    document.getElementById("c-food").textContent = fmt(food);
    document.getElementById("c-trans").textContent = fmt(trans);
    document.getElementById("c-act").textContent = fmt(act);
    document.getElementById("c-total").textContent = fmt(total);

    document.getElementById("c-remaining").textContent =
      remaining >= 0
        ? "Remaining Budget: " + fmt(remaining)
        : "Over budget by: " + fmt(-remaining);

    // Daily itinerary
    let html = "";

    for (let d = 0; d < days; d++) {
      let items = "";

      for (let k = 0; k < 3; k++) {
        const activity = scheduledActivities[d * 3 + k];

        if (activity) {
          items += `<li>${activity.name} - ${fmt(activity.cost)}</li>`;
        }
      }

      if (!items) {
        items = "<li>No activities available for this destination yet.</li>";
      }

      html += `
        <div class="day-card">
          <h3>Day ${d + 1} - ${destination}</h3>
          <ul>${items}</ul>
        </div>`;
    }

    document.getElementById("days-list").innerHTML = html;

    // Go to My Trips
    document.getElementById("save-trip").addEventListener("click", (e) => {
      e.preventDefault();
      window.location.href = "my-trips.html";
    });

  } catch (error) {
    console.error(error);
    document.getElementById("days-list").innerHTML =
      "<p>Could not load activities. Please try again.</p>";
  }
}
