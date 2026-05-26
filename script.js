const ACCESS_CODE = "1892651";
const ACCESS_STORAGE_KEY = "tspnAccessGranted";

const players = [
  {
    name: "Ishan",
    runs: 270,
    innings: 7,
    average: 38.57142857,
    ballsFaced: 77,
    strikeRate: 350.6493506,
    ballsBowled: 71,
    wickets: 11,
    runsGiven: 95,
    economy: 8.028169014,
    halfCenturies: 2,
    centuries: 0,
  },
  {
    name: "Piyush",
    runs: 121,
    innings: 7,
    average: 17.28571429,
    ballsFaced: 58,
    strikeRate: 208.6206897,
    ballsBowled: 73,
    wickets: 3,
    runsGiven: 175,
    economy: 14.38356164,
    halfCenturies: 0,
    centuries: 0,
  },
  {
    name: "Kruthik",
    runs: 85,
    innings: 6,
    average: 14.16666667,
    ballsFaced: 51,
    strikeRate: 166.6666667,
    ballsBowled: 47,
    wickets: 5,
    runsGiven: 141,
    economy: 18,
    halfCenturies: 0,
    centuries: 0,
  },
  {
    name: "Vihaan",
    runs: 3,
    innings: 1,
    average: 3,
    ballsFaced: 1,
    strikeRate: 300,
    ballsBowled: 6,
    wickets: 0,
    runsGiven: 36,
    economy: 36,
    halfCenturies: 0,
    centuries: 0,
  },
  {
    name: "Joshua",
    runs: 10,
    innings: 1,
    average: 10,
    ballsFaced: 10,
    strikeRate: 100,
    ballsBowled: 12,
    wickets: 1,
    runsGiven: 44,
    economy: 22,
    halfCenturies: 0,
    centuries: 0,
  },
];

const records = {
  highestTotal: {
    value: "60*(12)",
    player: "Ishan",
  },
  orangeCap: "Ishan",
  purpleCap: "Ishan",
  lowestTotal: {
    value: "7*(5)",
    player: "Piyush",
  },
};

const formatDecimal = (value) => {
  if (Number.isInteger(value)) {
    return value.toString();
  }
  return value.toFixed(2);
};

const formatStat = (label, value) => {
  const row = document.createElement("div");
  row.className = "stat-row";
  row.innerHTML = `<span>${label}</span><span>${value}</span>`;
  return row;
};

const renderHome = () => {
  const highlights = document.getElementById("home-highlights");
  if (highlights) {
    highlights.append(
      highlightBlock("Highest total", `${records.highestTotal.value}`),
      highlightBlock("Orange cap", records.orangeCap),
      highlightBlock("Purple cap", records.purpleCap),
      highlightBlock("Lowest total", `${records.lowestTotal.value}`)
    );
  }

  const leaders = document.getElementById("home-leaders");
  if (leaders) {
    const topRuns = [...players].sort((a, b) => b.runs - a.runs)[0];
    const topWickets = [...players].sort((a, b) => b.wickets - a.wickets)[0];
    const bestStrike = [...players].sort((a, b) => b.strikeRate - a.strikeRate)[0];

    leaders.append(
      leaderCard("Top run getter", topRuns.name, `${topRuns.runs} runs`),
      leaderCard("Top wicket taker", topWickets.name, `${topWickets.wickets} wickets`),
      leaderCard(
        "Best strike rate",
        bestStrike.name,
        formatDecimal(bestStrike.strikeRate)
      )
    );
  }

  const summary = document.getElementById("home-summary");
  if (summary) {
    summary.append(
      stripItem("Players", players.length),
      stripItem("Total runs", players.reduce((sum, p) => sum + p.runs, 0)),
      stripItem("Total wickets", players.reduce((sum, p) => sum + p.wickets, 0)),
      stripItem(
        "Best economy",
        formatDecimal(Math.min(...players.map((p) => p.economy)))
      )
    );
  }
};

const renderPlayers = () => {
  const tableBody = document.querySelector("#players-table tbody");
  if (tableBody) {
    players.forEach((player) => {
      const row = document.createElement("tr");
      row.innerHTML = `
        <td>${player.name}</td>
        <td>${player.runs}</td>
        <td>${player.innings}</td>
        <td>${formatDecimal(player.average)}</td>
        <td>${player.ballsFaced}</td>
        <td>${formatDecimal(player.strikeRate)}</td>
        <td>${player.ballsBowled}</td>
        <td>${player.wickets}</td>
        <td>${player.runsGiven}</td>
        <td>${formatDecimal(player.economy)}</td>
        <td>${player.halfCenturies}</td>
        <td>${player.centuries}</td>
      `;
      tableBody.appendChild(row);
    });
  }

  const cards = document.getElementById("player-cards");
  if (cards) {
    players.forEach((player, index) => {
      const card = document.createElement("article");
      card.className = "card";
      card.style.animationDelay = `${index * 0.05}s`;
      card.innerHTML = `
        <div class="card-header">
          <div>
            <div class="card-kicker">Player</div>
            <h3 class="card-title">${player.name}</h3>
          </div>
          <span class="pill">${player.innings} inns</span>
        </div>
        <div class="stat-row"><span>Runs</span><span>${player.runs}</span></div>
        <div class="stat-row"><span>Average</span><span>${formatDecimal(
          player.average
        )}</span></div>
        <div class="stat-row"><span>Strike rate</span><span>${formatDecimal(
          player.strikeRate
        )}</span></div>
        <div class="stat-row"><span>Wickets</span><span>${player.wickets}</span></div>
        <div class="stat-row"><span>Economy</span><span>${formatDecimal(
          player.economy
        )}</span></div>
      `;
      cards.appendChild(card);
    });
  }
};

const renderRecords = () => {
  const grid = document.getElementById("records-grid");
  if (grid) {
    const recordItems = [
      {
        title: "Highest total",
        value: records.highestTotal.value,
        player: records.highestTotal.player,
      },
      {
        title: "Orange cap",
        value: records.orangeCap,
        player: "Top run scorer",
      },
      {
        title: "Purple cap",
        value: records.purpleCap,
        player: "Top wicket taker",
      },
      {
        title: "Lowest total",
        value: records.lowestTotal.value,
        player: records.lowestTotal.player,
      },
    ];

    recordItems.forEach((record, index) => {
      const card = document.createElement("article");
      card.className = "record-card";
      card.style.animationDelay = `${index * 0.05}s`;
      card.innerHTML = `
        <div class="card-kicker">${record.title}</div>
        <div class="record-value">${record.value}</div>
        <div class="record-player">${record.player}</div>
      `;
      grid.appendChild(card);
    });
  }

  const summary = document.getElementById("records-summary");
  if (summary) {
    const bestAvg = [...players].sort((a, b) => b.average - a.average)[0];
    const mostInnings = [...players].sort((a, b) => b.innings - a.innings)[0];

    summary.append(
      stripItem("Best batting avg", `${bestAvg.name} (${formatDecimal(bestAvg.average)})`),
      stripItem("Most innings", `${mostInnings.name} (${mostInnings.innings})`),
      stripItem("Total balls faced", players.reduce((sum, p) => sum + p.ballsFaced, 0)),
      stripItem("Total balls bowled", players.reduce((sum, p) => sum + p.ballsBowled, 0))
    );
  }
};

const highlightBlock = (label, value) => {
  const block = document.createElement("div");
  block.className = "strip-item";
  block.innerHTML = `<span>${label}</span><span>${value}</span>`;
  return block;
};

const leaderCard = (label, name, value) => {
  const card = document.createElement("article");
  card.className = "card";
  card.innerHTML = `
    <div class="card-kicker">${label}</div>
    <h3 class="card-title">${name}</h3>
    <div class="record-value">${value}</div>
  `;
  return card;
};

const stripItem = (label, value) => {
  const item = document.createElement("div");
  item.className = "strip-item";
  item.innerHTML = `<span>${label}</span><span>${value}</span>`;
  return item;
};

const initAccessGate = () => {
  const hasAccess = localStorage.getItem(ACCESS_STORAGE_KEY) === "true";
  if (hasAccess) {
    return;
  }

  document.body.classList.add("access-locked");

  const overlay = document.createElement("div");
  overlay.className = "access-overlay";
  overlay.innerHTML = `
    <div class="access-card">
      <div class="access-brand">
        <span class="brand-mark">TSPN</span>
        <div>
          <div class="access-title">Cricinfo Access</div>
          <div class="access-subtitle">Community members only</div>
        </div>
      </div>
      <p>Enter the access code to unlock the league stats.</p>
      <form class="access-form">
        <input
          class="access-input"
          type="password"
          name="code"
          inputmode="numeric"
          autocomplete="one-time-code"
          placeholder="Access code"
          required
        />
        <button class="btn primary" type="submit">Unlock</button>
      </form>
      <div class="access-feedback" aria-live="polite"></div>
    </div>
  `;

  const form = overlay.querySelector(".access-form");
  const input = overlay.querySelector(".access-input");
  const feedback = overlay.querySelector(".access-feedback");

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const value = input.value.trim();
    if (value === ACCESS_CODE) {
      localStorage.setItem(ACCESS_STORAGE_KEY, "true");
      document.body.classList.remove("access-locked");
      overlay.remove();
      return;
    }
    feedback.textContent = "Access denied. Double-check the code.";
    input.value = "";
    input.focus();
  });

  document.body.appendChild(overlay);
  input.focus();
};

document.addEventListener("DOMContentLoaded", () => {
  initAccessGate();
  const page = document.body.dataset.page;
  if (page === "home") {
    renderHome();
  }
  if (page === "players") {
    renderPlayers();
  }
  if (page === "records") {
    renderRecords();
  }
});
