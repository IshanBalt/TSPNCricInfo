const ACCESS_CODE = "1892651";
const ACCESS_SESSION_KEY = "tspnAccessSession";
const ADMIN_CODE = "980827";
const GROQ_API_KEY = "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";
const GROQ_MODEL = "llama-3.1-70b-versatile";

const PLAYERS_STORAGE_KEY = "tspnPlayers";
const RECORDS_STORAGE_KEY = "tspnRecords";

let players = [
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

let records = {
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

const loadStoredData = () => {
  try {
    const storedPlayers = sessionStorage.getItem(PLAYERS_STORAGE_KEY);
    const storedRecords = sessionStorage.getItem(RECORDS_STORAGE_KEY);
    if (storedPlayers) {
      const parsed = JSON.parse(storedPlayers);
      if (Array.isArray(parsed) && parsed.length > 0) {
        players = parsed;
      }
    }
    if (storedRecords) {
      const parsed = JSON.parse(storedRecords);
      if (parsed && typeof parsed === "object") {
        records = parsed;
      }
    }
  } catch (error) {
    console.warn("Failed to load stored data", error);
  }
};

const storeData = () => {
  sessionStorage.setItem(PLAYERS_STORAGE_KEY, JSON.stringify(players));
  sessionStorage.setItem(RECORDS_STORAGE_KEY, JSON.stringify(records));
};

const updateRecordsFromPlayers = (parsedRecords = {}) => {
  const topRuns = [...players].sort((a, b) => b.runs - a.runs)[0];
  const topWickets = [...players].sort((a, b) => b.wickets - a.wickets)[0];

  records.orangeCap = topRuns?.name || "-";
  records.purpleCap = topWickets?.name || "-";

  if (parsedRecords.highestTotal) {
    records.highestTotal = parsedRecords.highestTotal;
  }
  if (parsedRecords.lowestTotal) {
    records.lowestTotal = parsedRecords.lowestTotal;
  }
};

const renderHome = () => {
  const highlights = document.getElementById("home-highlights");
  if (highlights) {
    highlights.innerHTML = "";
    highlights.append(
      highlightBlock("Highest total", `${records.highestTotal.value}`),
      highlightBlock("Orange cap", records.orangeCap),
      highlightBlock("Purple cap", records.purpleCap),
      highlightBlock("Lowest total", `${records.lowestTotal.value}`)
    );
  }

  const leaders = document.getElementById("home-leaders");
  if (leaders) {
    leaders.innerHTML = "";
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
    summary.innerHTML = "";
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
    tableBody.innerHTML = "";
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
    cards.innerHTML = "";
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
    grid.innerHTML = "";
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
      const variant = record.title.toLowerCase().replace(/\s+/g, "-");
      card.className = `record-card record-${variant}`;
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
    summary.innerHTML = "";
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

const parsePlayersFromPdfText = (text) => {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const headerIndex = lines.findIndex((line) =>
    line.toLowerCase().startsWith("player runs innings played")
  );
  if (headerIndex === -1) {
    return null;
  }

  const parsedPlayers = [];
  for (let i = headerIndex + 1; i < lines.length; i += 1) {
    const line = lines[i];
    if (line.toUpperCase().includes("HIGHEST TOTAL")) {
      break;
    }
    const tokens = line.split(/\s+/);
    if (tokens.length < 12) {
      continue;
    }
    const name = tokens[0];
    const stats = tokens.slice(1, 12).map(Number);
    if (stats.some((value) => Number.isNaN(value))) {
      continue;
    }
    parsedPlayers.push({
      name,
      runs: stats[0],
      innings: stats[1],
      average: stats[2],
      ballsFaced: stats[3],
      strikeRate: stats[4],
      ballsBowled: stats[5],
      wickets: stats[6],
      runsGiven: stats[7],
      economy: stats[8],
      halfCenturies: stats[9],
      centuries: stats[10],
    });
  }

  return parsedPlayers.length > 0 ? parsedPlayers : null;
};

const parseRecordsFromPdfText = (text) => {
  const normalized = text.replace(/\s+/g, " ").trim();
  const recordMatch = normalized.match(
    /HIGHEST TOTAL\s+ORANGE CAP\s+PURPLE CAP\s+LOWEST TOTAL\s+([0-9*()]+)\s+([A-Za-z]+)\s+([A-Za-z]+)\s+([A-Za-z]+)\s+([0-9*()]+)\s+([A-Za-z]+)/i
  );
  if (!recordMatch) {
    return {};
  }
  return {
    highestTotal: {
      value: recordMatch[1],
      player: recordMatch[2],
    },
    orangeCap: recordMatch[3],
    purpleCap: recordMatch[4],
    lowestTotal: {
      value: recordMatch[5],
      player: recordMatch[6],
    },
  };
};

const extractJson = (value) => {
  if (!value) {
    return null;
  }
  const trimmed = value.trim();
  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    return trimmed;
  }
  const match = trimmed.match(/\{[\s\S]*\}/);
  return match ? match[0] : null;
};

const parseWithGroq = async (text) => {
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You extract cricket stats from text and return strict JSON only. No markdown.",
        },
        {
          role: "user",
          content: `Parse this PDF text into JSON with this schema: { "players": [{ "name": string, "runs": number, "innings": number, "average": number, "ballsFaced": number, "strikeRate": number, "ballsBowled": number, "wickets": number, "runsGiven": number, "economy": number, "halfCenturies": number, "centuries": number }], "records": { "highestTotal": { "value": string, "player": string }, "orangeCap": string, "purpleCap": string, "lowestTotal": { "value": string, "player": string } } }. Only use data present in the text.\n\nPDF TEXT:\n${text}`,
        },
      ],
    }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error?.message || "Groq API error");
  }
  const message = data?.choices?.[0]?.message?.content || "";
  const jsonText = extractJson(message);
  if (!jsonText) {
    throw new Error("Groq response did not include JSON");
  }
  return JSON.parse(jsonText);
};

const handlePdfUpload = () => {
  const uploadInput = document.getElementById("pdf-upload");
  const uploadStatus = document.getElementById("pdf-status");
  const adminInput = document.getElementById("admin-code");
  const adminButton = document.getElementById("admin-unlock");
  if (!uploadInput) {
    return;
  }

  const setUploadEnabled = (enabled) => {
    uploadInput.disabled = !enabled;
    if (uploadStatus && enabled) {
      uploadStatus.textContent = "Admin verified. You can upload a PDF.";
    }
  };

  setUploadEnabled(false);

  if (adminButton && adminInput && uploadStatus) {
    adminButton.addEventListener("click", () => {
      const value = adminInput.value.trim();
      if (value === ADMIN_CODE) {
        setUploadEnabled(true);
        uploadStatus.textContent = "Admin verified. You can upload a PDF.";
        return;
      }
      uploadStatus.textContent = "Admin code incorrect.";
    });
  }

  uploadInput.addEventListener("change", async (event) => {
    if (uploadInput.disabled) {
      return;
    }
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    if (!window.pdfjsLib) {
      uploadStatus.textContent = "PDF parser not loaded.";
      return;
    }

    uploadStatus.textContent = "Reading PDF...";
    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      let fullText = "";
      for (let pageIndex = 1; pageIndex <= pdf.numPages; pageIndex += 1) {
        const page = await pdf.getPage(pageIndex);
        const content = await page.getTextContent();
        const pageText = content.items.map((item) => item.str).join(" ");
        fullText += `${pageText}\n`;
      }

      uploadStatus.textContent = "Parsing with Groq...";
      const groqResult = await parseWithGroq(fullText);
      if (!groqResult?.players || groqResult.players.length === 0) {
        uploadStatus.textContent = "Groq did not return player stats.";
        return;
      }
      players = groqResult.players;
      const parsedRecords = groqResult.records || {};
      updateRecordsFromPlayers(parsedRecords);
      if (parsedRecords.orangeCap) {
        records.orangeCap = parsedRecords.orangeCap;
      }
      if (parsedRecords.purpleCap) {
        records.purpleCap = parsedRecords.purpleCap;
      }

      storeData();
      renderPlayers();
      uploadStatus.textContent = "Stats updated from PDF.";
    } catch (error) {
      uploadStatus.textContent = "Failed to read PDF. Please try another file.";
      console.error(error);
    }
  });
};

const initAccessGate = () => {
  const hasSessionAccess = sessionStorage.getItem(ACCESS_SESSION_KEY) === "true";
  if (hasSessionAccess) {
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
      sessionStorage.setItem(ACCESS_SESSION_KEY, "true");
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
  loadStoredData();
  initAccessGate();
  const page = document.body.dataset.page;
  if (page === "home") {
    renderHome();
  }
  if (page === "players") {
    renderPlayers();
    handlePdfUpload();
  }
  if (page === "records") {
    renderRecords();
  }
});
