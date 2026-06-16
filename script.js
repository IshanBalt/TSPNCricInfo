const ACCESS_CODE = "1892651";
const ACCESS_SESSION_KEY = "tspnAccessSession";
const GROQ_API_KEY = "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";
const GROQ_MODEL = "llama-3.1-8b-instant";
const SHEET_ID = "1Rp9dZHtcBhyMqhsQuEi9eDEcjE_-M5xCtWt8XwOwm00";
const SHEET_STATS_GID = "0";
const GAMES_SHEET_ID = "12Ot8Lh1OQSmbqcAQwhWmaf-sEnIRSXxrZpXKDOsDg4k";

const PLAYERS_STORAGE_KEY = "tspnPlayers";
const RECORDS_STORAGE_KEY = "tspnRecords";
const RATINGS_STORAGE_KEY = "tspnRatings";
const RATINGS_SIGNATURE_KEY = "tspnRatingsSignature";
const GAMES_SEASON_CACHE_KEY = "tspnGameSeasons";
const THEME_STORAGE_KEY = "tspnTheme";
const OVERSEAS_PLAYERS = ["Kruthik", "Thomas"];
const OVERSEAS_PLAYER_ICON = "✈";
const DEFAULT_SEASON_LABEL = "June 2026";
const LEGACY_SEASON_LABEL = "May 2026";
const LEGACY_GAME_LOCK_MAX = 15;
const SEASON_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const formatPlayerDisplayName = (name) => {
  if (OVERSEAS_PLAYERS.includes(name)) {
    return `${name} ${OVERSEAS_PLAYER_ICON}`;
  }
  return name;
};

const normalizeGameText = (value) => String(value ?? "").trim().toLowerCase();

const parseGameNumber = (name) => {
  const text = String(name ?? "").trim();
  const match = text.match(/^game\s*(\d+)$/i);
  if (!match) {
    return null;
  }
  const number = Number(match[1]);
  return Number.isFinite(number) ? number : null;
};

const formatSeasonLabelFromDate = (date) => {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    return null;
  }
  return `${SEASON_MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
};

const normalizeSeasonYear = (yearText) => {
  const year = Number(yearText);
  if (!Number.isFinite(year)) {
    return null;
  }
  if (yearText.length === 2) {
    return 2000 + year;
  }
  return year;
};

const parseStrictMonthYear = (value) => {
  const text = String(value ?? "").trim();
  if (!text) {
    return null;
  }

  const numeric = text.match(/(\d{1,2})\s*\/\s*(\d{2,4})/);
  if (numeric) {
    const monthIndex = Number(numeric[1]) - 1;
    const year = normalizeSeasonYear(numeric[2]);
    if (year && monthIndex >= 0 && monthIndex < 12) {
      return `${SEASON_MONTHS[monthIndex]} ${year}`;
    }
  }

  const named = text.match(/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s*\/\s*(\d{2,4})/i);
  if (named) {
    const monthIndex = SEASON_MONTHS.findIndex((month) => month.toLowerCase().startsWith(named[1].toLowerCase()));
    const year = normalizeSeasonYear(named[2]);
    if (year && monthIndex !== -1) {
      return `${SEASON_MONTHS[monthIndex]} ${year}`;
    }
  }

  return null;
};

const getCurrentSeasonLabel = () => formatSeasonLabelFromDate(new Date()) || DEFAULT_SEASON_LABEL;

const loadGameSeasonCache = () => {
  if (typeof localStorage === "undefined") {
    return {};
  }
  try {
    const stored = localStorage.getItem(GAMES_SEASON_CACHE_KEY);
    const parsed = stored ? JSON.parse(stored) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch (error) {
    return {};
  }
};

const saveGameSeasonCache = (cache) => {
  if (typeof localStorage === "undefined") {
    return;
  }
  try {
    localStorage.setItem(GAMES_SEASON_CACHE_KEY, JSON.stringify(cache || {}));
  } catch (error) {
    // ignore storage errors
  }
};

const parseSeasonCandidate = (value) => {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  if (value instanceof Date) {
    return formatSeasonLabelFromDate(value);
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    if (value > 25000 && value < 60000) {
      const excelDate = new Date(Date.UTC(1899, 11, 30) + (value * 86400 * 1000));
      return formatSeasonLabelFromDate(excelDate);
    }
    return null;
  }

  const text = String(value).trim();
  if (!text) {
    return null;
  }

  const monthSlashYearMatch = text.match(/^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s/-]+(\d{4})$/i);
  if (monthSlashYearMatch) {
    const monthIndex = SEASON_MONTHS.findIndex((month) => month.toLowerCase().startsWith(monthSlashYearMatch[1].toLowerCase()));
    if (monthIndex !== -1) {
      return `${SEASON_MONTHS[monthIndex]} ${monthSlashYearMatch[2]}`;
    }
  }

  const numericMonthYearMatch = text.match(/^(\d{1,2})[\s/-]+(\d{2,4})$/);
  if (numericMonthYearMatch) {
    const monthIndex = Number(numericMonthYearMatch[1]) - 1;
    const year = normalizeSeasonYear(numericMonthYearMatch[2]);
    if (monthIndex >= 0 && monthIndex < 12) {
      return `${SEASON_MONTHS[monthIndex]} ${year}`;
    }
  }

  const monthYearMatch = text.match(/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s/-]+(\d{2,4})/i);
  if (monthYearMatch) {
    const monthIndex = SEASON_MONTHS.findIndex((month) => month.toLowerCase().startsWith(monthYearMatch[1].toLowerCase()));
    if (monthIndex !== -1) {
      const year = normalizeSeasonYear(monthYearMatch[2]);
      return year ? `${SEASON_MONTHS[monthIndex]} ${year}` : null;
    }
  }

  const isoMatch = text.match(/^(\d{2,4})[-/](\d{1,2})(?:[-/]\d{1,2})?$/);
  if (isoMatch) {
    const year = normalizeSeasonYear(isoMatch[1]);
    const monthIndex = Number(isoMatch[2]) - 1;
    if (year && monthIndex >= 0 && monthIndex < 12) {
      return `${SEASON_MONTHS[monthIndex]} ${year}`;
    }
  }

  const parsed = new Date(text);
  return Number.isNaN(parsed.getTime()) ? null : formatSeasonLabelFromDate(parsed);
};

const normalizeGameRecord = (game) => {
  if (!game || typeof game !== "object") {
    return null;
  }
  return {
    ...game,
    season: game.season || DEFAULT_SEASON_LABEL,
  };
};

const extractGameSeason = (game) => {
  if (!game || typeof game !== "object") {
    return DEFAULT_SEASON_LABEL;
  }

  const gameNumber = parseGameNumber(game.name);
  if (gameNumber !== null && gameNumber <= LEGACY_GAME_LOCK_MAX) {
    return LEGACY_SEASON_LABEL;
  }

  const sheetSeasonCell = parseSeasonCandidate(game.seasonCell);
  if (sheetSeasonCell) {
    return sheetSeasonCell;
  }

  const directSeason = parseSeasonCandidate(game.season);
  if (directSeason) {
    return directSeason;
  }

  const seasonKeys = ["season", "month", "date", "game_date", "match_date", "played_on", "fixture_date"];
  for (const row of game.rows || []) {
    for (const [key, value] of Object.entries(row)) {
      if (!seasonKeys.some((seasonKey) => key.includes(seasonKey))) {
        continue;
      }
      const label = parseSeasonCandidate(value);
      if (label) {
        return label;
      }
    }
  }

  const sheetSeason = parseSeasonCandidate(game.name);
  if (sheetSeason && !/^game\d+$/i.test(normalizeGameText(game.name))) {
    return sheetSeason;
  }

  return DEFAULT_SEASON_LABEL;
};

const extractGamePlayerName = (row) => {
  if (!row || typeof row !== "object") {
    return "";
  }
  const preferredKeys = Object.keys(row).filter((key) => /player|name/i.test(key));
  for (const key of preferredKeys) {
    const value = String(row[key] ?? "").trim();
    if (value) {
      return value;
    }
  }
  for (const key of ["player", "name", "player_name", "player_name_"]) {
    const value = String(row[key] ?? "").trim();
    if (value) {
      return value;
    }
  }
  return "";
};

const getLoadedGames = () => {
  const seasonCache = loadGameSeasonCache();
  const sourceGames = Array.isArray(games) && games.length > 0 ? games : (() => {
    if (typeof sessionStorage === "undefined") {
      return [];
    }
    const stored = sessionStorage.getItem("tspnGames");
    if (!stored) {
      return [];
    }
    try {
      return JSON.parse(stored);
    } catch (error) {
      return [];
    }
  })();

  return sourceGames.map(normalizeGameRecord).filter(Boolean).map((game) => ({
    ...game,
    season: extractGameSeason(game) || seasonCache[game.name] || getCurrentSeasonLabel(),
  }));
};

const shouldIgnoreGameSheet = (sheetName) => {
  const normalized = normalizeGameText(sheetName);
  return normalized.includes("raw data") || normalized.includes("rawdata");
};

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

let ratings = {};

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
    const storedRatings = localStorage.getItem(RATINGS_STORAGE_KEY);
    if (storedRatings) {
      const parsed = JSON.parse(storedRatings);
      if (parsed && typeof parsed === "object") {
        ratings = parsed;
      }
    }
  } catch (error) {
    console.warn("Failed to load stored data", error);
  }
};

const storeData = () => {
  sessionStorage.setItem(PLAYERS_STORAGE_KEY, JSON.stringify(players));
  sessionStorage.setItem(RECORDS_STORAGE_KEY, JSON.stringify(records));
  localStorage.setItem(RATINGS_STORAGE_KEY, JSON.stringify(ratings));
};

const getRatingsSignature = () => {
  const signature = players.map((player) => ({
    name: player.name,
    runs: player.runs,
    innings: player.innings,
    average: player.average,
    ballsFaced: player.ballsFaced,
    strikeRate: player.strikeRate,
    ballsBowled: player.ballsBowled,
    wickets: player.wickets,
    runsGiven: player.runsGiven,
    economy: player.economy,
    halfCenturies: player.halfCenturies,
    centuries: player.centuries,
  }));
  return JSON.stringify(signature);
};

const refreshRatingsIfNeeded = async (force = false) => {
  const signature = getRatingsSignature();
  const cachedSignature = localStorage.getItem(RATINGS_SIGNATURE_KEY);
  if (!force && cachedSignature === signature) {
    return { refreshed: false };
  }
  const result = await generateRatings();
  localStorage.setItem(RATINGS_SIGNATURE_KEY, signature);
  return { refreshed: true, result };
};

const fetchSheetCsv = async (gid) => {
  const url = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv&gid=${gid}`;
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Google Sheet fetch failed (${response.status}).`);
  }
  return response.text();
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
      highlightBlock("Orange cap", formatPlayerDisplayName(records.orangeCap)),
      highlightBlock("Purple cap", formatPlayerDisplayName(records.purpleCap)),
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
      leaderCard("Top run getter", formatPlayerDisplayName(topRuns.name), `${topRuns.runs} runs`),
      leaderCard("Top wicket taker", formatPlayerDisplayName(topWickets.name), `${topWickets.wickets} wickets`),
      leaderCard(
        "Best strike rate",
        formatPlayerDisplayName(bestStrike.name),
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
  renderPedestal();
  renderRecap();
};

const renderPedestal = () => {
  const container = document.getElementById("home-pedestal");
  if (!container) return;
  if (!players.length || !Object.keys(ratings).length) {
    container.innerHTML = "";
    return;
  }

  const ranked = [...players]
    .map((p) => {
      const r = ratings[p.name];
      const overall = r ? (r.batting + r.bowling) / 2 : 0;
      return { ...p, overall };
    })
    .sort((a, b) => b.overall - a.overall)
    .slice(0, 3);

  container.innerHTML = "";
  const pedestal = document.createElement("div");
  pedestal.className = "pedestal";

  const places = [
    { rank: 2, label: "2nd", cls: "pedestal-2nd" },
    { rank: 1, label: "1st", cls: "pedestal-1st" },
    { rank: 3, label: "3rd", cls: "pedestal-3rd" },
  ];

  for (const place of places) {
    const player = ranked[place.rank - 1];
    if (!player) continue;

    const spot = document.createElement("div");
    spot.className = `pedestal-spot ${place.cls}`;

    const card = document.createElement("div");
    card.className = "pedestal-player";

    if (place.rank === 1) {
      const crown = document.createElement("div");
      crown.className = "pedestal-crown";
      crown.textContent = "👑";
      card.appendChild(crown);
    }

    const rankBadge = document.createElement("div");
    rankBadge.className = "pedestal-rank";
    rankBadge.textContent = place.rank;
    card.appendChild(rankBadge);

    const avatar = document.createElement("div");
    avatar.className = "pedestal-avatar";
    avatar.textContent = player.name.charAt(0).toUpperCase();
    card.appendChild(avatar);

    const name = document.createElement("div");
    name.className = "pedestal-name";
    name.textContent = formatPlayerDisplayName(player.name);
    card.appendChild(name);

    const rating = document.createElement("div");
    rating.className = "pedestal-rating";
    rating.textContent = formatRating(player.overall);
    card.appendChild(rating);

    const stats = document.createElement("div");
    stats.className = "pedestal-stats";
    stats.innerHTML = `
      <span>Runs <strong>${player.runs}</strong></span>
      <span>Wkts <strong>${player.wickets}</strong></span>
    `;
    card.appendChild(stats);

    spot.appendChild(card);

    const block = document.createElement("div");
    block.className = "pedestal-block";
    block.textContent = place.label;
    spot.appendChild(block);

    pedestal.appendChild(spot);
  }

  container.appendChild(pedestal);
};

const RECAP_CACHE_PREFIX = "tspnRecap_";

const renderRecap = async () => {
  const container = document.getElementById("home-recap");
  if (!container) return;

  const activeGames = getLoadedGames();
  if (!activeGames.length) {
    container.innerHTML = '<p class="recap-empty">No game data available yet.</p>';
    return;
  }

  const latest = activeGames[activeGames.length - 1];
  const summary = summarizeSeasonGame(latest);
  const cacheKey = RECAP_CACHE_PREFIX + summary.name;
  const cached = localStorage.getItem(cacheKey);

  const renderRecapContent = (recapText) => {
    container.innerHTML = '<div class="recap-header"><span class="recap-game-name"></span><span class="recap-season"></span></div><div class="recap-text"></div>';
    container.querySelector(".recap-game-name").textContent = summary.name;
    container.querySelector(".recap-season").textContent = "Season " + summary.season;
    container.querySelector(".recap-text").textContent = recapText;
  };

  if (cached) {
    renderRecapContent(cached);
    return;
  }

  container.innerHTML = '<div class="recap-loading"><span></span><span></span><span></span></div>';

  try {
    const recap = await generateGameRecap(summary);
    localStorage.setItem(cacheKey, recap);
    renderRecapContent(recap);
  } catch (err) {
    container.innerHTML = `<p class="recap-error">Could not generate recap. ${err.message}</p>`;
  }
};

const generateGameRecap = async (summary) => {
  if (!GROQ_API_KEY) throw new Error("Missing Groq API key.");

  const topScorer = summary.topRuns ? `${summary.topRuns.name} (${summary.topRuns.runs})` : "N/A";
  const topWicket = summary.topWickets ? `${summary.topWickets.name} (${summary.topWickets.wickets})` : "N/A";

  const payload = {
    model: "llama-3.3-70b-versatile",
    temperature: 0.3,
    messages: [
      {
        role: "system",
        content: "You are a cricket commentator for TSPN Cricinfo. Write a concise 2-3 sentence recap of the game based only on the provided stats. Use an energetic, sportscaster tone. Include specific player names and numbers. Do not add anything not in the data.",
      },
      {
        role: "user",
        content: `Summarize this TSPN cricket game in 2-3 energetic sentences:
Game: ${summary.name}
Season: ${summary.season}
Total runs: ${summary.totalRuns}
Total wickets: ${summary.totalWickets}
Winner: ${summary.winner || "N/A"} ${summary.winnerScore || ""}
Top scorer: ${topScorer}
Top wicket taker: ${topWicket}
Player count: ${summary.playerCount}`,
      },
    ],
  };

  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${GROQ_API_KEY}` },
    body: JSON.stringify(payload),
  });

  let data;
  try { data = await response.json(); } catch { throw new Error("Groq returned non-JSON."); }
  if (!response.ok) {
    const detail = data?.error?.message || data?.error || response.statusText;
    throw new Error(`Groq error (${response.status}): ${detail}`);
  }
  return data?.choices?.[0]?.message?.content || "No recap generated.";
};

// Timeline functions
const processPlayerCareerData = (playerName) => {
  const activeGames = getLoadedGames();
  const career = {
    name: playerName,
    games: [],
    milestones: [],
    careerStats: {
      runs: 0,
      wickets: 0,
      average: 0,
      strikeRate: 0,
      economy: 0,
      innings: 0,
      bestPerformance: null,
    },
  };

  activeGames.forEach((game) => {
    const summary = summarizeSeasonGame(game);
    const playerData = game.rows.find((row) => {
      const rowName = extractGamePlayerName(row);
      return rowName && formatPlayerDisplayName(rowName) === playerName;
    });

    if (!playerData) return;

    const runs = readSeasonNumber(playerData, [/^runs?$/, /runs?_scored/i, /batting.*runs/i]);
    const wickets = readSeasonNumber(playerData, [/^wickets?$/, /^wkts?$/, /wickets?_taken/i]);
    const ballsFaced = readSeasonNumber(playerData, [/^balls?_?faced$/i, /batting.*balls/i]);
    const ballsBowled = readSeasonNumber(playerData, [/^balls?_?bowled$/i, /bowling.*balls/i]);
    const runsGiven = readSeasonNumber(playerData, [/^runs?_?given$/i, /bowling.*runs/i]);

    const gameRecord = {
      name: summary.name,
      season: summary.season,
      runs: runs || 0,
      wickets: wickets || 0,
      ballsFaced: ballsFaced || 0,
      ballsBowled: ballsBowled || 0,
      runsGiven: runsGiven || 0,
      innings: (runs > 0 ? 1 : 0) + (wickets > 0 ? 1 : 0),
      date: game.name || `Game ${career.games.length + 1}`,
    };

    career.games.push(gameRecord);

    career.careerStats.runs += gameRecord.runs;
    career.careerStats.wickets += gameRecord.wickets;
    career.careerStats.innings += gameRecord.innings;
    career.careerStats.ballsFaced += gameRecord.ballsFaced;
    career.careerStats.ballsBowled += gameRecord.ballsBowled;
    career.careerStats.runsGiven += gameRecord.runsGiven;

    if (!career.careerStats.bestPerformance || gameRecord.runs > career.careerStats.bestPerformance.runs) {
      career.careerStats.bestPerformance = {
        type: "batting",
        value: gameRecord.runs,
        game: gameRecord.name,
        date: gameRecord.date,
      };
    }
    if (!career.careerStats.bestPerformance || gameRecord.wickets > career.careerStats.bestPerformance.wickets) {
      career.careerStats.bestPerformance = {
        type: "bowling",
        value: gameRecord.wickets,
        game: gameRecord.name,
        date: gameRecord.date,
      };
    }
  });

  if (career.careerStats.innings > 0) {
    career.careerStats.average = career.careerStats.runs / career.careerStats.innings;
    career.careerStats.strikeRate = career.careerStats.runs > 0 ? (career.careerStats.runs / career.careerStats.ballsFaced) * 100 : 0;
    career.careerStats.economy = career.careerStats.ballsBowled > 0 ? (career.careerStats.runsGiven / career.careerStats.ballsBowled) * 6 : 0;
  }

  career.games.sort((a, b) => a.season.localeCompare(b.season) || a.name.localeCompare(b.name));

  return career;
};

const generateMilestones = (career) => {
  const milestones = [];
  const totalRuns = career.careerStats.runs;
  const totalWickets = career.careerStats.wickets;
  const avgRuns = career.careerStats.average;
  const strkRate = career.careerStats.strikeRate;
  const econ = career.careerStats.economy;

  const milestonesConfig = [
    {
      name: "First runs",
      value: 1,
      type: "runs",
      icon: "⚾",
      description: "Scored first runs in career",
    },
    {
      name: "50 runs",
      value: 50,
      type: "runs",
      icon: "🏏",
      description: "Reached 50 career runs",
    },
    {
      name: "100 runs",
      value: 100,
      type: "runs",
      icon: "🏏",
      description: "Reached 100 career runs",
    },
    {
      name: "500 runs",
      value: 500,
      type: "runs",
      icon: "🏏",
      description: "Reached 500 career runs",
    },
    {
      name: "1000 runs",
      value: 1000,
      type: "runs",
      icon: "🏏",
      description: "Reached 1000 career runs",
    },
    {
      name: "First wicket",
      value: 1,
      type: "wickets",
      icon: "🏆",
      description: "Took first wicket",
    },
    {
      name: "10 wickets",
      value: 10,
      type: "wickets",
      icon: "🏆",
      description: "Reached 10 career wickets",
    },
    {
      name: "30 wickets",
      value: 30,
      type: "wickets",
      icon: "🏆",
      description: "Reached 30 career wickets",
    },
    {
      name: "50 wickets",
      value: 50,
      type: "wickets",
      icon: "🏆",
      description: "Reached 50 career wickets",
    },
    {
      name: "Best batting average",
      value: 50,
      type: "average",
      icon: "📊",
      description: "Reached 50.00 batting average",
    },
    {
      name: "Best strike rate",
      value: 150,
      type: "strikeRate",
      icon: "⚡",
      description: "Reached 150.00 strike rate",
    },
    {
      name: "Best economy",
      value: 4.5,
      type: "economy",
      icon: "💧",
      description: "Reached 4.50 economy",
    },
  ];

  milestonesConfig.forEach((milestone) => {
    const reached = career.careerStats[milestone.type] >= milestone.value;
    let progress = 0;
    if (milestone.type === "runs") progress = Math.min((totalRuns / milestone.value) * 100, 100);
    else if (milestone.type === "wickets") progress = Math.min((totalWickets / milestone.value) * 100, 100);
    else if (milestone.type === "average") progress = Math.min((avgRuns / milestone.value) * 100, 100);
    else if (milestone.type === "strikeRate") progress = Math.min((strkRate / milestone.value) * 100, 100);
    else if (milestone.type === "economy") progress = Math.min((milestone.value / econ) * 100, 100);

    milestones.push({
      ...milestone,
      reached,
      progress: Math.round(progress),
      remaining: Math.max(0, milestone.value - career.careerStats[milestone.type]),
    });
  });

  return milestones.sort((a, b) => a.value - b.value);
};

const renderTimeline = (career) => {
  const container = document.getElementById("timeline-container");
  if (!container) return;

  container.innerHTML = "";

  const headerCard = document.createElement("div");
  headerCard.className = "card timeline-header-card";
  headerCard.innerHTML = `
    <div class="card-header">
      <div>
        <div class="card-kicker">Career Overview</div>
        <h3 class="card-title">${career.name}</h3>
      </div>
      <div class="timeline-stats-summary">
        <div class="summary-stat">
          <span class="summary-label">Runs</span>
          <span class="summary-value">${career.careerStats.runs}</span>
        </div>
        <div class="summary-stat">
          <span class="summary-label">Wickets</span>
          <span class="summary-value">${career.careerStats.wickets}</span>
        </div>
        <div class="summary-stat">
          <span class="summary-label">Average</span>
          <span class="summary-value">${career.careerStats.average.toFixed(2)}</span>
        </div>
        <div class="summary-stat">
          <span class="summary-label">Strike Rate</span>
          <span class="summary-value">${career.careerStats.strikeRate.toFixed(2)}</span>
        </div>
        <div class="summary-stat">
          <span class="summary-label">Economy</span>
          <span class="summary-value">${career.careerStats.economy.toFixed(2)}</span>
        </div>
      </div>
    </div>
  `;
  container.appendChild(headerCard);

  const timelineSection = document.createElement("div");
  timelineSection.className = "timeline-section";

  const timelineChart = document.createElement("div");
  timelineChart.className = "chart-card";
  timelineChart.innerHTML = `
    <div class="chart-header">
      <h3>Career Progression</h3>
      <span class="chart-subtitle">Runs and wickets over time</span>
    </div>
    <div class="timeline-visualization">
      <div class="timeline-axis">
        <div class="timeline-markers">
          <span>Season 1</span>
          <span>Season 2</span>
          <span>Season 3</span>
          <span>Season 4</span>
          <span>Season 5</span>
        </div>
      </div>
      <div class="timeline-progress">
        <div class="timeline-runs-track">
          <div class="timeline-runs-bar" id="timeline-runs-bar"></div>
        </div>
        <div class="timeline-wickets-track">
          <div class="timeline-wickets-bar" id="timeline-wickets-bar"></div>
        </div>
      </div>
      <div class="timeline-legend">
        <div class="legend-item">
          <div class="legend-color runs-color"></div>
          <span>Runs (${career.careerStats.runs})</span>
        </div>
        <div class="legend-item">
          <div class="legend-color wickets-color"></div>
          <span>Wickets (${career.careerStats.wickets})</span>
        </div>
      </div>
    </div>
  `;
  timelineSection.appendChild(timelineChart);
  container.appendChild(timelineSection);

  const gamesSection = document.createElement("div");
  gamesSection.className = "chart-card timeline-games-card";
  gamesSection.innerHTML = `
    <div class="chart-header">
      <h3>Game History</h3>
      <span class="chart-subtitle">Individual game performances</span>
    </div>
    <div class="timeline-games-list" id="timeline-games-list">
      ${career.games.map((game, index) => `
        <div class="timeline-game-item">
          <div class="game-info">
            <span class="game-name">${game.name}</span>
            <span class="game-season">Season ${game.season}</span>
          </div>
          <div class="game-stats">
            <span class="stat-item">R ${game.runs}</span>
            <span class="stat-item">W ${game.wickets}</span>
            <span class="stat-item">I ${game.innings}</span>
          </div>
        </div>
      `).join("")}
    </div>
  `;
  container.appendChild(gamesSection);

  const milestonesSection = document.createElement("div");
  milestonesSection.className = "chart-card timeline-milestones-card";
  const incompleteMilestones = career.milestones.filter((m) => !m.reached);
  milestonesSection.innerHTML = `
    <div class="chart-header">
      <h3>Career Milestones</h3>
      <span class="chart-subtitle">Goals and achievements</span>
    </div>
    <div class="timeline-milestones-grid">
      ${career.milestones.map((milestone) => `
        <div class="milestone-item ${milestone.reached ? "reached" : ""}">
          <div class="milestone-icon">
            <span>${milestone.icon}</span>
          </div>
          <div class="milestone-info">
            <h4 class="milestone-name">${milestone.name}</h4>
            <p class="milestone-desc">${milestone.description}</p>
            ${milestone.reached
                ? `
                  <div class="milestone-achieved">✓ Achieved</div>
                `
                : `
                  <div class="milestone-progress">
                    <div class="progress-bar-bg">
                      <div class="progress-bar-fill" style="width: ${milestone.progress}%"></div>
                    </div>
                    <span class="progress-text">${milestone.progress}% (${milestone.remaining} remaining)</span>
                  </div>
                `}
          </div>
        </div>
      `).join("")}
    </div>
  `;
  container.appendChild(milestonesSection);

  if (career.games.length > 0) {
    const maxRuns = Math.max(...career.games.map((g) => g.runs));
    const maxWickets = Math.max(...career.games.map((g) => g.wickets));

    const runsBar = document.getElementById("timeline-runs-bar");
    const wicketsBar = document.getElementById("timeline-wickets-bar");

    if (runsBar && maxRuns > 0) {
      const runsPercentage = Math.min((maxRuns / Math.max(...career.games.map((g) => g.runs || 1))) * 100, 100);
      runsBar.style.height = `${runsPercentage}%`;
      runsBar.title = `${career.games[0].runs} runs (Season ${career.games[0].season})`;
    }

    if (wicketsBar && maxWickets > 0) {
      const wicketsPercentage = Math.min((maxWickets / Math.max(...career.games.map((g) => g.wickets || 1))) * 100, 100);
      wicketsBar.style.height = `${wicketsPercentage}%`;
      wicketsBar.title = `${career.games[0].wickets} wickets (Season ${career.games[0].season})`;
    }
  }
};

const initTimeline = () => {
  const playerSelect = document.getElementById("timeline-player-select");
  const allPlayers = [...new Set([...players, ...Object.values(ratings).flatMap((r) => Object.keys(r))])];

  allPlayers.forEach((player) => {
    const option = document.createElement("option");
    option.value = player;
    option.textContent = formatPlayerDisplayName(player);
    playerSelect.appendChild(option);
  });

  playerSelect.addEventListener("change", (e) => {
    const playerName = e.target.value;
    if (playerName) {
      const career = processPlayerCareerData(playerName);
      career.milestones = generateMilestones(career);
      renderTimeline(career);
    } else {
      const container = document.getElementById("timeline-container");
      if (container) {
        container.innerHTML = `
          <div class="timeline-empty-state">
            <div class="timeline-icon">📈</div>
            <h3>Select a player to view their journey timeline</h3>
            <p>Watch their career evolve from first game to today</p>
          </div>
        `;
      }
    }
  });
};

const renderTimelinePage = () => {
  const playerSelect = document.getElementById("timeline-player-select");
  if (!playerSelect) return;

  const initTimelineWithRetry = () => {
    const allPlayers = [...new Set([...players, ...Object.values(ratings).flatMap((r) => Object.keys(r))])];
    
    if (allPlayers.length === 0) {
      setTimeout(initTimelineWithRetry, 100);
      return;
    }

    playerSelect.innerHTML = '<option value="">Select a player...</option>';
    allPlayers.forEach((player) => {
      const option = document.createElement("option");
      option.value = player;
      option.textContent = formatPlayerDisplayName(player);
      playerSelect.appendChild(option);
    });

    playerSelect.addEventListener("change", (e) => {
      const playerName = e.target.value;
      if (playerName) {
        const career = processPlayerCareerData(playerName);
        career.milestones = generateMilestones(career);
        renderTimeline(career);
      } else {
        const container = document.getElementById("timeline-container");
        if (container) {
          container.innerHTML = `
            <div class="timeline-empty-state">
              <div class="timeline-icon">📈</div>
              <h3>Select a player to view their journey timeline</h3>
              <p>Watch their career evolve from first game to today</p>
            </div>
          `;
        }
      }
    });

    if (playerSelect.options.length > 1) {
      playerSelect.value = playerSelect.options[1].value;
      const event = new Event("change");
      playerSelect.dispatchEvent(event);
    }
  };

  initTimelineWithRetry();
};

const renderPlayers = () => {
  const tableBody = document.querySelector("#players-table tbody");
  if (tableBody) {
    tableBody.innerHTML = "";
    players.forEach((player) => {
      const row = document.createElement("tr");
      row.innerHTML = `
        <td>${formatPlayerDisplayName(player.name)}</td>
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
            <h3 class="card-title">${formatPlayerDisplayName(player.name)}</h3>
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
      stripItem("Best batting avg", `${formatPlayerDisplayName(bestAvg.name)} (${formatDecimal(bestAvg.average)})`),
      stripItem("Most innings", `${formatPlayerDisplayName(mostInnings.name)} (${mostInnings.innings})`),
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

const clampRating = (value) => {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.min(10, Math.max(0, value));
};

const formatRating = (value) => clampRating(value).toFixed(1);

let runsChart = null;
let wicketsChart = null;
let profileRunsChart = null;
let profileWicketsChart = null;
let profileRadarChart = null;
let nrrAutoRefreshHandle = null;

const getChartColors = (count) => {
  const palette = [
    "#d81f26",
    "#f2b705",
    "#121212",
    "#f08b4f",
    "#2f7d32",
    "#3f6ab8",
    "#7e2f8e",
    "#8c564b",
  ];
  const colors = [];
  for (let i = 0; i < count; i += 1) {
    colors.push(palette[i % palette.length]);
  }
  return colors;
};

const renderRatingsCharts = () => {
  const runsCanvas = document.getElementById("runs-chart");
  const wicketsCanvas = document.getElementById("wickets-chart");
  if (!runsCanvas || !wicketsCanvas || typeof Chart === "undefined") {
    return;
  }

  const labels = players.map((player) => formatPlayerDisplayName(player.name));
  const runsData = players.map((player) => player.runs);
  const wicketsData = players.map((player) => player.wickets);
  const colors = getChartColors(players.length);

  if (runsChart) {
    runsChart.destroy();
  }
  if (wicketsChart) {
    wicketsChart.destroy();
  }

  runsChart = new Chart(runsCanvas, {
    type: "pie",
    data: {
      labels,
      datasets: [
        {
          data: runsData,
          backgroundColor: colors,
        },
      ],
    },
    options: {
      plugins: {
        legend: { position: "bottom" },
      },
    },
  });

  wicketsChart = new Chart(wicketsCanvas, {
    type: "pie",
    data: {
      labels,
      datasets: [
        {
          data: wicketsData,
          backgroundColor: colors,
        },
      ],
    },
    options: {
      plugins: {
        legend: { position: "bottom" },
      },
    },
  });
};
//Calculates the ratings of each player based on runs, average runs per game, strike rate, half centuries, centuries.
/*const computeBattingRating = (player) => {
  const runsScore = Math.min(player.runs / 300, 1) * 4;
  const avgScore = Math.min(player.average / 50, 1) * 3;
  const srScore = Math.min(player.strikeRate / 200, 1) * 2;
  const milestoneScore = Math.min(player.halfCenturies * 0.4 + player.centuries * 0.8, 1) * 1;
  return clampRating(runsScore + avgScore + srScore + milestoneScore);
};*/


const computeBattingRating = (player) => {
  const avgScore = Math.min(player.average / 35, 1) * 5;
  const srScore = Math.min(player.strikeRate / 180, 1) * 5;

  return clampRating(avgScore + srScore);
};


/*const computeBowlingRating = (player) => {
  const wicketScore = Math.min(player.wickets / 15, 1) * 5;
  const economyBase = player.economy > 0 ? Math.min(10 / player.economy, 1) : 0;
  const economyScore = economyBase * 3;
  const volumeScore = Math.min(player.ballsBowled / 120, 1) * 2;
  return clampRating(wicketScore + economyScore + volumeScore);
};*/
const computeBowlingRating = (player) => {
  const economyBase = player.economy > 0 ? Math.min(6 / player.economy, 1) : 0;
  const economyScore = economyBase * 5;

  const estimatedInnings = player.ballsBowled / 12;
  const wicketRate = player.wickets / estimatedInnings;
  const wicketScore = Math.min(wicketRate / 0.5, 1) * 4;

  const wicketCostScore = player.wickets > 0 
    ? Math.min(6 / (player.economy * (player.ballsBowled / player.wickets / 6)), 1) * 1
    : 0;

  return clampRating(economyScore + wicketScore + wicketCostScore);
};

const renderRatings = () => {
  const grid = document.getElementById("ratings-grid");
  const status = document.getElementById("rating-status");
  if (!grid) {
    return;
  }
  grid.innerHTML = "";
  const hasRatings = Object.keys(ratings).length > 0;
  if (status) {
    status.textContent = hasRatings
      ? "Ratings generated from the latest Google Sheet sync."
      : "Sync the Google Sheet to generate ratings.";
  }

  players.forEach((player) => {
    const playerRating = ratings[player.name] || { batting: 0, bowling: 0 };
    const battingValue = formatRating(playerRating.batting);
    const bowlingValue = formatRating(playerRating.bowling);
    const overallValue = formatRating(((Number(playerRating.batting) || 0) + (Number(playerRating.bowling) || 0)) / 2);
    const card = document.createElement("article");
    card.className = "rating-card";
    card.innerHTML = `
      <div class="rating-header">
        <h3>${formatPlayerDisplayName(player.name)}</h3>
        <div class="rating-number">${overallValue}</div>
      </div>
      <div class="rating-row">
        <div class="rating-meta">
          <span class="rating-label">Batting rating</span>
          <span class="rating-value">${battingValue}</span>
        </div>
        <div class="rating-bar">
          <div class="rating-fill" style="width: ${Number(battingValue) * 10}%"></div>
        </div>
      </div>
      <div class="rating-row">
        <div class="rating-meta">
          <span class="rating-label">Bowling rating</span>
          <span class="rating-value">${bowlingValue}</span>
        </div>
        <div class="rating-bar">
          <div class="rating-fill" style="width: ${Number(bowlingValue) * 10}%"></div>
        </div>
      </div>
    `;
    grid.appendChild(card);
  });

  renderRatingsCharts();
};

const formatCompareValue = (value) => {
  if (!Number.isFinite(value)) {
    return "-";
  }
  return Number.isInteger(value) ? value.toString() : value.toFixed(2);
};

const formatOptionalNumber = (value) => {
  if (value === "" || value === null || value === undefined) {
    return "-";
  }
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? formatCompareValue(numericValue) : String(value);
};

const buildCompareRows = (playerA, playerB) => {
  const rows = [
    { label: "Runs", key: "runs", better: "higher" },
    { label: "Average", key: "average", better: "higher" },
    { label: "Strike rate", key: "strikeRate", better: "higher" },
    { label: "Wickets", key: "wickets", better: "higher" },
    { label: "Economy", key: "economy", better: "lower" },
  ];

  return rows.map((row) => {
    const valueA = Number(playerA?.[row.key] ?? 0);
    const valueB = Number(playerB?.[row.key] ?? 0);
    const scoreA = row.better === "lower" ? (valueA > 0 ? 1 / valueA : 0) : valueA;
    const scoreB = row.better === "lower" ? (valueB > 0 ? 1 / valueB : 0) : valueB;
    const total = scoreA + scoreB;
    const percentA = total > 0 ? (scoreA / total) * 100 : 50;
    const percentB = 100 - percentA;
    return {
      label: row.label,
      valueA,
      valueB,
      percentA,
      percentB,
    };
  });
};

const requestGroqProjection = async (player) => {
  if (!GROQ_API_KEY) {
    throw new Error("Missing Groq API key.");
  }
  if (!player) {
    throw new Error("Missing player stats.");
  }
  const payload = {
    model: GROQ_MODEL,
    temperature: 0.2,
    messages: [
      {
        role: "system",
        content:
          "You predict cricket player next-match outcomes. Return strict JSON only.",
      },
      {
        role: "user",
        content: `Predict next-match batting runs and wickets taken based only on these stats.
Return JSON: { "runs": number, "wickets": number }.

Player stats:
Name: ${player.name}
Runs: ${player.runs}
Innings: ${player.innings}
Average: ${player.average}
Balls Faced: ${player.ballsFaced}
Strike Rate: ${player.strikeRate}
Balls Bowled: ${player.ballsBowled}
Wickets Taken: ${player.wickets}
Runs Given: ${player.runsGiven}
Economy: ${player.economy}
Half-Centuries: ${player.halfCenturies}
Centuries: ${player.centuries}`,
      },
    ],
  };

  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${GROQ_API_KEY}`,
    },
    body: JSON.stringify(payload),
  });

  let data;
  try {
    data = await response.json();
  } catch (error) {
    throw new Error("Groq API returned non-JSON response.");
  }

  if (!response.ok) {
    const detail = data?.error?.message || data?.error || response.statusText;
    throw new Error(`Groq API error (${response.status}): ${detail}`);
  }

  const message = data?.choices?.[0]?.message?.content || "";
  let parsed;
  try {
    parsed = JSON.parse(message);
  } catch (error) {
    throw new Error("Groq response was not valid JSON.");
  }

  return {
    runs: Math.max(0, Number(parsed.runs) || 0),
    wickets: Math.max(0, Number(parsed.wickets) || 0),
  };
};

const fallbackProjection = (player) => {
  const innings = player.innings > 0 ? player.innings : 1;
  const avgRuns = player.runs / innings;
  const runs = Math.max(0, Math.round(avgRuns));
  const wickets = Math.max(0, Math.round(player.wickets / innings));
  return { runs, wickets };
};

const renderCompare = async () => {
  const selectA = document.getElementById("compare-player-a");
  const selectB = document.getElementById("compare-player-b");
  const grid = document.getElementById("compare-grid");
  const aiStatus = document.getElementById("compare-ai-status");
  const aiA = document.getElementById("compare-ai-a");
  const aiB = document.getElementById("compare-ai-b");
  const aiNameA = document.getElementById("compare-ai-name-a");
  const aiNameB = document.getElementById("compare-ai-name-b");

  if (!selectA || !selectB || !grid || !aiStatus || !aiA || !aiB || !aiNameA || !aiNameB) {
    return;
  }

  const playerA = players.find((player) => player.name === selectA.value);
  const playerB = players.find((player) => player.name === selectB.value);
  if (!playerA || !playerB) {
    grid.innerHTML = "";
    aiStatus.textContent = "Select two players to compare.";
    aiNameA.textContent = "Player A";
    aiNameB.textContent = "Player B";
    aiA.textContent = "-";
    aiB.textContent = "-";
    return;
  }

  aiNameA.textContent = formatPlayerDisplayName(playerA.name);
  aiNameB.textContent = formatPlayerDisplayName(playerB.name);

  const rows = buildCompareRows(playerA, playerB);
  grid.innerHTML = rows
    .map(
      (row) => `
      <div class="compare-row">
        <div class="compare-label">${row.label}</div>
        <div class="compare-values">
          <span>${formatCompareValue(row.valueA)}</span>
          <span>${formatCompareValue(row.valueB)}</span>
        </div>
        <div class="compare-bar">
          <div class="compare-fill compare-a" style="width: ${row.percentA.toFixed(1)}%"></div>
          <div class="compare-fill compare-b" style="width: ${row.percentB.toFixed(1)}%"></div>
        </div>
      </div>
    `
    )
    .join("");

  aiStatus.textContent = "AI projections for next match.";
  const fallbackA = fallbackProjection(playerA);
  const fallbackB = fallbackProjection(playerB);
  aiA.textContent = `${fallbackA.runs} runs · ${fallbackA.wickets} wickets`;
  aiB.textContent = `${fallbackB.runs} runs · ${fallbackB.wickets} wickets`;
};

// --- Simulation: random 2-player teams and win % ---
const computePlayerOverallFromRatings = (name) => {
  const r = ratings[name] || { batting: 0, bowling: 0 };
  const batting = Number(r.batting) || 0;
  const bowling = Number(r.bowling) || 0;
  return (batting + bowling) / 2;
};

const aggregateTeamStats = (teamPlayers) => {
  const aggregated = {
    runs: 0,
    innings: 0,
    average: 0,
    strikeRate: 0,
    wickets: 0,
    economy: 0,
    overallRatings: [],
  };
  teamPlayers.forEach((p) => {
    aggregated.runs += Number(p.runs) || 0;
    aggregated.innings += Number(p.innings) || 0;
    aggregated.average += Number(p.average) || 0;
    aggregated.strikeRate += Number(p.strikeRate) || 0;
    aggregated.wickets += Number(p.wickets) || 0;
    aggregated.economy += Number(p.economy) || 0;
    aggregated.overallRatings.push(computePlayerOverallFromRatings(p.name));
  });
  const count = teamPlayers.length || 1;
  // use mean where appropriate
  aggregated.average = aggregated.average / count;
  aggregated.strikeRate = aggregated.strikeRate / count;
  aggregated.economy = aggregated.economy / count;
  aggregated.teamOverall = aggregated.overallRatings.reduce((s, v) => s + v, 0) / count;
  return aggregated;
};

const buildTeamCompareRows = (teamA, teamB) => {
  const rows = [
    { label: "Runs", key: "runs", better: "higher" },
    { label: "Average", key: "average", better: "higher" },
    { label: "Strike rate", key: "strikeRate", better: "higher" },
    { label: "Wickets", key: "wickets", better: "higher" },
    { label: "Economy", key: "economy", better: "lower" },
  ];

  return rows.map((row) => {
    const valueA = Number(teamA[row.key] ?? 0);
    const valueB = Number(teamB[row.key] ?? 0);
    const scoreA = row.better === "lower" ? (valueA > 0 ? 1 / valueA : 0) : valueA;
    const scoreB = row.better === "lower" ? (valueB > 0 ? 1 / valueB : 0) : valueB;
    const total = scoreA + scoreB;
    const percentA = total > 0 ? (scoreA / total) * 100 : 50;
    const percentB = 100 - percentA;
    return {
      label: row.label,
      valueA,
      valueB,
      percentA,
      percentB,
    };
  });
};

const computeWinPercent = (teamAOverall, teamBOverall) => {
  const a = Number(teamAOverall) || 0;
  const b = Number(teamBOverall) || 0;
  if (a + b === 0) return { a: 50, b: 50 };
  const pA = a / (a + b);
  return { a: +(pA * 100).toFixed(1), b: +((1 - pA) * 100).toFixed(1) };
};

const renderSimulation = () => {
  const container = document.getElementById("simulation-result");
  if (!container) return;
  container.innerHTML = "";

  // create area placeholders; teams get filled when generated
  const wrapper = document.createElement("div");
  wrapper.className = "simulation-wrapper";

  wrapper.innerHTML = `
    <div class="sim-teams">
      <article class="card sim-team" id="team-a">
        <div class="card-header"><div><div class="card-kicker">Team A</div><h3 class="card-title"></h3></div><div class="pill" id="team-a-win">-</div></div>
        <div class="sim-players" id="team-a-players"></div>
        <div class="sim-stats" id="team-a-stats"></div>
      </article>
      <article class="card sim-team" id="team-b">
        <div class="card-header"><div><div class="card-kicker">Team B</div><h3 class="card-title"></h3></div><div class="pill" id="team-b-win">-</div></div>
        <div class="sim-players" id="team-b-players"></div>
        <div class="sim-stats" id="team-b-stats"></div>
      </article>
    </div>
    <div class="sim-compare" id="sim-compare"></div>
  `;

  container.appendChild(wrapper);
};

const generateAndShowSimulation = () => {
  if (!players || players.length < 4) {
    alert("Not enough players to generate teams (need at least 4).");
    return;
  }

  // shuffle copy
  const pool = [...players];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const teamAPlayers = pool.slice(0, 2);
  const teamBPlayers = pool.slice(2, 4);

  const teamA = aggregateTeamStats(teamAPlayers);
  const teamB = aggregateTeamStats(teamBPlayers);

  // render player lists
  const renderPlayerList = (elId, teamPlayers) => {
    const el = document.getElementById(elId);
    if (!el) return;
    el.innerHTML = teamPlayers
      .map(
        (p) => `
        <div class="player-pill sim-player">
          <strong>${formatPlayerDisplayName(p.name)}</strong>
          <div class="small">Runs: ${p.runs} · Wkts: ${p.wickets}</div>
        </div>`
      )
      .join("");
  };

  renderPlayerList("team-a-players", teamAPlayers);
  renderPlayerList("team-b-players", teamBPlayers);

  // render stats
  const renderStats = (elId, agg) => {
    const el = document.getElementById(elId);
    if (!el) return;
    el.innerHTML = `
      <div class="strip-item"><span>Runs</span><span>${agg.runs}</span></div>
      <div class="strip-item"><span>Average</span><span>${formatDecimal(agg.average)}</span></div>
      <div class="strip-item"><span>Strike rate</span><span>${formatDecimal(agg.strikeRate)}</span></div>
      <div class="strip-item"><span>Wickets</span><span>${agg.wickets}</span></div>
      <div class="strip-item"><span>Economy</span><span>${formatDecimal(agg.economy)}</span></div>
      <div class="strip-item"><span>Team overall</span><span>${formatRating(agg.teamOverall)}</span></div>
    `;
  };

  renderStats("team-a-stats", teamA);
  renderStats("team-b-stats", teamB);

  // win %
  const win = computeWinPercent(teamA.teamOverall, teamB.teamOverall);
  const teamAPill = document.getElementById("team-a-win");
  const teamBPill = document.getElementById("team-b-win");
  if (teamAPill) teamAPill.textContent = `${win.a}%`;
  if (teamBPill) teamBPill.textContent = `${win.b}%`;

  // Highlight higher-percent team (apply winner/loser classes)
  const teamAEl = document.getElementById("team-a");
  const teamBEl = document.getElementById("team-b");
  if (teamAEl) {
    teamAEl.classList.remove("winner", "loser");
  }
  if (teamBEl) {
    teamBEl.classList.remove("winner", "loser");
  }
  if (teamAPill) {
    teamAPill.classList.remove("winner", "loser");
  }
  if (teamBPill) {
    teamBPill.classList.remove("winner", "loser");
  }
  const aNum = Number(win.a || 0);
  const bNum = Number(win.b || 0);
  if (aNum > bNum) {
    if (teamAEl) teamAEl.classList.add("winner");
    if (teamBEl) teamBEl.classList.add("loser");
    if (teamAPill) teamAPill.classList.add("winner");
    if (teamBPill) teamBPill.classList.add("loser");
  } else if (bNum > aNum) {
    if (teamBEl) teamBEl.classList.add("winner");
    if (teamAEl) teamAEl.classList.add("loser");
    if (teamBPill) teamBPill.classList.add("winner");
    if (teamAPill) teamAPill.classList.add("loser");
  }

  // compare rows
  const rows = buildTeamCompareRows(teamA, teamB);
  const compEl = document.getElementById("sim-compare");
  if (compEl) {
    compEl.innerHTML = rows
      .map(
        (row) => `
        <div class="compare-row">
          <div class="compare-label">${row.label}</div>
          <div class="compare-values"><span>${formatCompareValue(row.valueA)}</span><span>${formatCompareValue(row.valueB)}</span></div>
          <div class="compare-bar">
            <div class="compare-fill compare-a" style="width: ${row.percentA.toFixed(1)}%"></div>
            <div class="compare-fill compare-b" style="width: ${row.percentB.toFixed(1)}%"></div>
          </div>
        </div>
      `
      )
      .join("");
  }
};

const initSimulation = () => {
  const btn = document.getElementById("sim-generate");
  if (btn) {
    btn.addEventListener("click", () => {
      // ensure ratings exist
      if (Object.keys(ratings).length === 0) {
        // generate from current players
        generateRatings();
      }
      generateAndShowSimulation();
    });
  }
  renderSimulation();
};

const initCompare = () => {
  const selectA = document.getElementById("compare-player-a");
  const selectB = document.getElementById("compare-player-b");
  if (!selectA || !selectB) {
    return;
  }

  const options = players
    .map((player) => player.name)
    .sort((a, b) => a.localeCompare(b));

  const buildOptions = (select) => {
    select.innerHTML = "<option value=\"\">Select player</option>";
    options.forEach((name) => {
      const option = document.createElement("option");
      option.value = name;
      option.textContent = formatPlayerDisplayName(name);
      select.appendChild(option);
    });
  };

  buildOptions(selectA);
  buildOptions(selectB);

  selectA.addEventListener("change", renderCompare);
  selectB.addEventListener("change", renderCompare);
};

// --- Profiles page: per-player trends and radar ---
const findHeaderKey = (hdr, regex) => {
  const idx = hdr.findIndex((h) => regex.test(h));
  return idx === -1 ? null : hdr[idx].toLowerCase().replace(/\s+/g, "_");
};

const computePlayerGameStats = (playerName) => {
  const stats = [];
  for (const g of games || []) {
    const header = g.header || [];
    const nameIndex = header.findIndex((h) => /player|name/i.test(h));
    const nameKey = nameIndex !== -1 ? header[nameIndex].toLowerCase().replace(/\s+/g, "_") : null;
    const runsKey = findHeaderKey(header, /runs?|score|batting.*runs|runs_scored/i);
    const wktsKey = findHeaderKey(header, /wicket|wkts|wickets_taken|wickets/i);

    let foundRow = null;
    if (nameKey) {
      foundRow = g.rows.find((r) => {
        const candidate = String(r[nameKey] ?? "").trim();
        return candidate === playerName || candidate.includes(playerName);
      });
    }

    // Fallback: search any column values for the player name if the dedicated name column wasn't found
    if (!foundRow) {
      foundRow = g.rows.find((r) =>
        Object.values(r).some((v) => String(v ?? "").toLowerCase().includes(String(playerName).toLowerCase()))
      );
    }

    let runs = foundRow && runsKey ? Number(foundRow[runsKey] ?? null) : null;
    let wickets = foundRow && wktsKey ? Number(foundRow[wktsKey] ?? null) : null;

    // If headers for runs/wickets weren't found, try to infer from numeric columns in the row
    if (foundRow && (runs === null || wickets === null)) {
      const numericEntries = Object.entries(foundRow)
        .map(([k, v]) => ({ k, v }))
        .filter(({ v }) => Number.isFinite(v));

      if ((runs === null) && numericEntries.length > 0) {
        // pick the largest numeric value as runs (common heuristic)
        runs = numericEntries.reduce((mx, cur) => (Number(cur.v) > mx ? Number(cur.v) : mx), -Infinity);
        if (!Number.isFinite(runs)) runs = null;
      }

      if ((wickets === null) && numericEntries.length > 0) {
        // pick a small-number candidate (<=15) as wickets if available, otherwise the smallest numeric value
        const small = numericEntries.map((e) => Number(e.v)).filter((n) => n >= 0 && n <= 15);
        if (small.length > 0) {
          wickets = Math.min(...small);
        } else {
          const vals = numericEntries.map((e) => Number(e.v));
          wickets = Math.min(...vals);
        }
        if (!Number.isFinite(wickets)) wickets = null;
      }
    }
    stats.push({ game: g.name || "", runs: Number.isFinite(runs) ? runs : null, wickets: Number.isFinite(wickets) ? wickets : null });
  }
  return stats;
};

const mean = (arr) => {
  const v = arr.filter((n) => Number.isFinite(n));
  if (v.length === 0) return 0;
  return v.reduce((s, x) => s + x, 0) / v.length;
};

const stddev = (arr) => {
  const v = arr.filter((n) => Number.isFinite(n));
  if (v.length === 0) return 0;
  const m = mean(v);
  const variance = v.reduce((s, x) => s + (x - m) ** 2, 0) / v.length;
  return Math.sqrt(variance);
};

const computeTrend = (values) => {
  const v = values.filter((n) => Number.isFinite(n));
  if (v.length < 2) return "static";
  const N = 3;
  const recent = v.slice(-N);
  const previous = v.slice(-2 * N, -N);
  const recentMean = mean(recent);
  const prevMean = mean(previous.length ? previous : v.slice(0, Math.max(1, v.length - recent.length)));
  const eps = 0.08; // 8% threshold
  if (prevMean === 0) {
    return recentMean > 0 ? "upwards" : "static";
  }
  if (recentMean >= prevMean * (1 + eps)) return "upwards";
  if (recentMean <= prevMean * (1 - eps)) return "downwards";
  return "static";
};

const updateProfileCharts = (playerName) => {
  const stats = computePlayerGameStats(playerName);
  const hasGameData = stats && stats.length > 0;

  // Render progress bars for runs and wickets per game
  const runsContainer = document.getElementById("profile-runs-chart");
  const wktsContainer = document.getElementById("profile-wickets-chart");
  
  if (!hasGameData) {
    if (runsContainer) runsContainer.innerHTML = "<p style='color: #999; padding: 1rem;'>No game data available.</p>";
    if (wktsContainer) wktsContainer.innerHTML = "<p style='color: #999; padding: 1rem;'>No game data available.</p>";
  } else {
    const runsData = stats.map((s) => (Number.isFinite(s.runs) ? s.runs : null));
    const wktsData = stats.map((s) => (Number.isFinite(s.wickets) ? s.wickets : null));

    if (runsContainer) {
      runsContainer.innerHTML = "";
      const nonNullRuns = runsData.filter((v) => v !== null);
      const maxRuns = nonNullRuns.length > 0 ? Math.max(...nonNullRuns) : 1;
      const barsWrapper = document.createElement("div");
      barsWrapper.style.cssText = "display: flex; flex-direction: column; gap: 0.75rem;";
      
      stats.forEach((stat) => {
        const runs = stat.runs !== null ? stat.runs : 0;
        const percent = maxRuns > 0 ? (runs / maxRuns) * 100 : 0;
        
        const row = document.createElement("div");
        row.style.cssText = "display: flex; flex-direction: column; gap: 0.25rem;";
        row.innerHTML = `
          <div style="font-size: 0.85rem; font-weight: 500; color: #666;">${stat.game || "Game"}</div>
          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <div style="flex: 1; height: 28px; background: #f0f0f0; border-radius: 4px; overflow: hidden; border: 1px solid #e0e0e0;">
              <div style="height: 100%; width: ${Math.min(100, percent)}%; background: linear-gradient(90deg, #d81f26, #ff4d52); transition: width 0.3s ease; display: flex; align-items: center; justify-content: flex-end; padding-right: 8px; color: white; font-size: 0.75rem; font-weight: 600;"></div>
            </div>
            <span style="font-size: 0.85rem; font-weight: 600; min-width: 3rem; text-align: right; color: #333;">${runs}</span>
          </div>
        `;
        barsWrapper.appendChild(row);
      });
      runsContainer.appendChild(barsWrapper);
    }

    // Wickets progress bars
    if (wktsContainer) {
      wktsContainer.innerHTML = "";
      const nonNullWkts = wktsData.filter((v) => v !== null);
      const maxWkts = nonNullWkts.length > 0 ? Math.max(...nonNullWkts) : 1;
      const barsWrapper = document.createElement("div");
      barsWrapper.style.cssText = "display: flex; flex-direction: column; gap: 0.75rem;";
      
      stats.forEach((stat) => {
        const wickets = stat.wickets !== null ? stat.wickets : 0;
        const percent = maxWkts > 0 ? (wickets / maxWkts) * 100 : 0;
        
        const row = document.createElement("div");
        row.style.cssText = "display: flex; flex-direction: column; gap: 0.25rem;";
        row.innerHTML = `
          <div style="font-size: 0.85rem; font-weight: 500; color: #666;">${stat.game || "Game"}</div>
          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <div style="flex: 1; height: 28px; background: #f0f0f0; border-radius: 4px; overflow: hidden; border: 1px solid #e0e0e0;">
              <div style="height: 100%; width: ${Math.min(100, percent)}%; background: linear-gradient(90deg, #121212, #424242); transition: width 0.3s ease; display: flex; align-items: center; justify-content: flex-end; padding-right: 8px; color: white; font-size: 0.75rem; font-weight: 600;"></div>
            </div>
            <span style="font-size: 0.85rem; font-weight: 600; min-width: 3rem; text-align: right; color: #333;">${wickets}</span>
          </div>
        `;
        barsWrapper.appendChild(row);
      });
      wktsContainer.appendChild(barsWrapper);
    }
  }

  // Radar: compute metrics relative to the league (normalize across players)
  const player = players.find((p) => p.name === playerName) || {};

  // Build raw arrays for each metric across league
  const runsArr = players.map((p) => Number(p.runs) || 0);
  const srArr = players.map((p) => Number(p.strikeRate) || 0);
  const wktsArr = players.map((p) => Number(p.wickets) || 0);
  const econArr = players.map((p) => (p.economy > 0 ? Number(p.economy) : Infinity));

  // Consistency: compute raw consistency score per player (higher is better)
  const consistencyRaw = players.map((pl) => {
    const pstats = computePlayerGameStats(pl.name);
    if (!pstats || pstats.length === 0) return 5; // fallback
    const vals = pstats.map((s) => s.runs).filter((n) => Number.isFinite(n));
    if (vals.length === 0) return 5;
    const c = stddev(vals);
    const m = mean(vals);
    return m === 0 ? 5 : Math.max(0, Math.min(10, (1 - c / (m + 1)) * 10));
  });

  const normalize = (arr, invert = false) => {
    const finite = arr.filter((v) => Number.isFinite(v));
    const min = finite.length ? Math.min(...finite) : 0;
    const max = finite.length ? Math.max(...finite) : min;
    return (v) => {
      if (!Number.isFinite(v)) return 0;
      // if invert=true, better values are lower (e.g., economy)
      const raw = invert ? (1 / (v || 1)) : v;
      const rawMin = invert ? (1 / (max || 1)) : min;
      const rawMax = invert ? (1 / (min || 1)) : max;
      if (rawMax === rawMin) return 5;
      const t = (raw - rawMin) / (rawMax - rawMin);
      return Math.max(0, Math.min(10, t * 10));
    };
  };

  const normRuns = normalize(runsArr);
  const normSR = normalize(srArr);
  const normWkts = normalize(wktsArr);
  const normEcon = normalize(econArr, true); // lower economy is better
  const normCons = normalize(consistencyRaw);

  const runsScore = normRuns(Number(player.runs) || 0);
  const srScore = normSR(Number(player.strikeRate) || 0);
  const consistencyScore = normCons(consistencyRaw[players.findIndex((p) => p.name === playerName)] ?? 5);
  const econScore = normEcon(player.economy > 0 ? Number(player.economy) : Infinity);
  const wktsScore = normWkts(Number(player.wickets) || 0);
  const overall = (runsScore + srScore + consistencyScore + econScore + wktsScore) / 5;

  const radarCanvas = document.getElementById("profile-radar-chart");
  if (radarCanvas && typeof Chart !== "undefined") {
    if (profileRadarChart) profileRadarChart.destroy();
    profileRadarChart = new Chart(radarCanvas, {
      type: "radar",
      data: {
        labels: ["Runs", "Strike rate", "Consistency", "Economy", "Wickets", "Overall"],
        datasets: [
          {
            label: playerName,
            data: [runsScore, srScore, consistencyScore, econScore, wktsScore, overall],
            backgroundColor: "rgba(216,31,38,0.12)",
            borderColor: "#d81f26",
            pointBackgroundColor: "#fff",
          },
        ],
      },
      options: { scales: { r: { beginAtZero: true, max: 10 } } },
    });
  }

  // Equivalents
  const equivContainer = document.getElementById("profile-equivalents");
  if (equivContainer) {
    renderEquivCard(player, equivContainer);
  }

  // Trend tags
  const runsDataValues = hasGameData ? stats.map((s) => s.runs) : [];
  const wktsDataValues = hasGameData ? stats.map((s) => s.wickets) : [];
  const runsTrend = computeTrend(runsDataValues);
  const wktsTrend = computeTrend(wktsDataValues);
  const runsTag = document.getElementById("profile-runs-trend");
  const wktsTag = document.getElementById("profile-wkts-trend");
  if (runsTag) {
    runsTag.textContent = runsTrend === "upwards" ? "Upwards" : runsTrend === "downwards" ? "Downwards" : "Static";
    runsTag.className = `trend-tag ${runsTrend}`;
  }
  if (wktsTag) {
    wktsTag.textContent = wktsTrend === "upwards" ? "Upwards" : wktsTrend === "downwards" ? "Downwards" : "Static";
    wktsTag.className = `trend-tag ${wktsTrend}`;
  }
};

const initProfiles = () => {
  // Ensure games are available: try sessionStorage fallback if not loaded via XLSX
  if ((!games || games.length === 0) && typeof sessionStorage !== "undefined") {
    const stored = sessionStorage.getItem("tspnGames");
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          games = parsed;
        }
      } catch (e) {
        // ignore
      }
    }
  }
  const select = document.getElementById("profile-player-select");
  if (!select) return;
  select.innerHTML = "";
  const empty = document.createElement("option");
  empty.value = "";
  empty.textContent = "Select player";
  select.appendChild(empty);
  players.map((p) => p.name).sort((a, b) => a.localeCompare(b)).forEach((name) => {
    const opt = document.createElement("option");
    opt.value = name;
    opt.textContent = name;
    select.appendChild(opt);
  });
  select.addEventListener("change", (e) => {
    const name = e.target.value;
    if (name) updateProfileCharts(name);
  });
};

const generateRatings = async () => {
  ratings = {};
  for (const player of players) {
    ratings[player.name] = {
      batting: Number(computeBattingRating(player).toFixed(1)),
      bowling: Number(computeBowlingRating(player).toFixed(1)),
    };
  }
  storeData();
  return { failures: 0, total: players.length, errors: [] };
};

const parseCsvRows = (text) => {
  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const next = text[i + 1];

    if (char === '"') {
      if (inQuotes && next === '"') {
        cell += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (char === "," && !inQuotes) {
      row.push(cell.trim());
      cell = "";
      continue;
    }

    if ((char === "\n" || char === "\r") && !inQuotes) {
      if (char === "\r" && next === "\n") {
        i += 1;
      }
      row.push(cell.trim());
      if (row.some((value) => value !== "")) {
        rows.push(row);
      }
      row = [];
      cell = "";
      continue;
    }

    cell += char;
  }

  row.push(cell.trim());
  if (row.some((value) => value !== "")) {
    rows.push(row);
  }

  return rows;
};

const parseRecordCell = (value) => {
  if (!value) {
    return { value: "", player: "" };
  }
  const parts = value.split(/\r?\n/).map((part) => part.trim()).filter(Boolean);
  if (parts.length >= 2) {
    return { value: parts[0], player: parts[1] };
  }
  return { value: value.trim(), player: "" };
};

const parseCsvData = (text) => {
  const rows = parseCsvRows(text);
  const headerIndex = rows.findIndex(
    (row) => row[0]?.toLowerCase() === "player"
  );
  if (headerIndex === -1) {
    throw new Error("CSV header row not found.");
  }

  const parsedPlayers = [];
  let recordsRowIndex = -1;

  for (let i = headerIndex + 1; i < rows.length; i += 1) {
    const row = rows[i];
    if (row.some((cell) => cell.toUpperCase().includes("HIGHEST TOTAL"))) {
      recordsRowIndex = i;
      break;
    }
    if (!row[0]) {
      continue;
    }
    const stats = row.slice(1, 12).map((value) => Number(value));
    if (stats.length < 11 || stats.some((value) => Number.isNaN(value))) {
      continue;
    }
    parsedPlayers.push({
      name: row[0],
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

  if (parsedPlayers.length === 0) {
    throw new Error("No player rows found in CSV.");
  }

  const parsedRecords = {};
  if (recordsRowIndex !== -1) {
    const recordValuesRow = rows.slice(recordsRowIndex + 1).find((row) =>
      row.some((cell) => cell)
    );
    if (recordValuesRow) {
      const highest = parseRecordCell(recordValuesRow[2]);
      const orangeCap = recordValuesRow[4]?.trim() || "";
      const purpleCap = recordValuesRow[7]?.trim() || "";
      const lowest = parseRecordCell(recordValuesRow[10]);
      if (highest.value) {
        parsedRecords.highestTotal = highest;
      }
      if (lowest.value) {
        parsedRecords.lowestTotal = lowest;
      }
      if (orangeCap) {
        parsedRecords.orangeCap = orangeCap;
      }
      if (purpleCap) {
        parsedRecords.purpleCap = purpleCap;
      }
    }
  }

  return { players: parsedPlayers, records: parsedRecords };
};

const loadSheetData = async () => {
  try {
    const text = await fetchSheetCsv(SHEET_STATS_GID);
    const parsed = parseCsvData(text);
    if (parsed && parsed.players) {
      players = parsed.players;
    }
    if (parsed && parsed.records) {
      updateRecordsFromPlayers(parsed.records);
    } else {
      updateRecordsFromPlayers({});
    }
    storeData();
    return parsed;
  } catch (error) {
    throw error;
  }
};

let games = [];

const fetchGamesWorkbook = async () => {
  const url = `https://docs.google.com/spreadsheets/d/${GAMES_SHEET_ID}/export?format=xlsx&cacheBust=${Date.now()}`;
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Games workbook fetch failed (${response.status}).`);
  }
  if (typeof XLSX === "undefined") {
    throw new Error("XLSX library is not available.");
  }
  const buffer = await response.arrayBuffer();
  return XLSX.read(buffer, { type: "array" });
};

const parseGameSheet = (worksheet, sheetName) => {
  const rows = XLSX.utils.sheet_to_json(worksheet, { header: 1, raw: false, defval: "" });
  const header = rows && rows.length > 0 ? rows[0].map((cell) => String(cell || "").trim()) : [];
  const cellCandidates = ["M6", "L6", "N6", "M5", "M7"];
  let seasonCell = "";
  for (const cellRef of cellCandidates) {
    const ref = worksheet?.[cellRef];
    const value = ref?.w ?? ref?.v ?? ref?.h ?? "";
    if (String(value ?? "").trim() !== "") {
      seasonCell = value;
      break;
    }
  }
  if (String(seasonCell ?? "").trim() === "") {
    const rowValue = rows?.[5]?.[12] ?? rows?.[5]?.[11] ?? rows?.[4]?.[12] ?? rows?.[6]?.[12] ?? "";
    if (String(rowValue ?? "").trim() !== "") {
      seasonCell = rowValue;
    }
  }
  const hasSeasonCell = String(seasonCell || "").trim() !== "";
  const strictSeason = parseStrictMonthYear(seasonCell);
  const dataRows = rows
    .slice(1)
    .filter((row) => row.some((cell) => String(cell || "").trim() !== ""))
    .map((row) => {
      const entry = {};
      header.forEach((column, index) => {
        const key = column.toLowerCase().replace(/\s+/g, "_");
        entry[key] = row[index] !== undefined ? row[index] : "";
      });
      return entry;
    });

  const normalizedRows = dataRows.map((row) => {
    const nextRow = { ...row };
    for (const key of Object.keys(nextRow)) {
      const value = nextRow[key];
      const raw = String(value);
      const cleaned = raw.replace(/[^0-9.-]/g, "");
      const looksLikeDate = /(\b\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}\b|\b\d{4}[\/-]\d{1,2}[\/-]\d{1,2}\b|\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{4}\b)/i.test(raw);
      const keyLooksLikeDate = /date|season|month|played_on|match_date|game_date|fixture_date/i.test(key);
      if (!keyLooksLikeDate && !looksLikeDate && raw.trim() !== "" && cleaned !== "" && !Number.isNaN(Number(cleaned))) {
        nextRow[key] = Number(cleaned);
      }
    }
    return nextRow;
  });

  if (!hasSeasonCell && dataRows.length === 0) {
    return null;
  }

  const winner = normalizedRows.find((row) => String(row.winner || "").trim());
  const players = normalizedRows.map((row) => row.player || row.player_ || row.name || "").filter(Boolean);
  const season = strictSeason || extractGameSeason({ name: sheetName, seasonCell, header, rows: normalizedRows }) || getCurrentSeasonLabel();

  return {
    name: sheetName,
    header,
    rows: normalizedRows,
    seasonCell,
    season,
    winner: winner?.winner ?? "",
    winnerScore: winner?.winner_score ?? "",
    winnerIndex: winner?.winner_index ?? "",
    playerCount: players.length,
  };
};

const loadGamesData = async () => {
  const status = document.getElementById("games-status");
  if (status) {
    status.textContent = "Loading published game sheets...";
  }
  const workbook = await fetchGamesWorkbook();
  const parsedGames = [];
  const seasonCache = loadGameSeasonCache();
  const gameSheetNames = [...workbook.SheetNames]
    .filter((sheetName) => !shouldIgnoreGameSheet(sheetName))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  for (const sheetName of gameSheetNames) {
    const worksheet = workbook.Sheets[sheetName];
    const parsed = parseGameSheet(worksheet, sheetName);
    if (parsed) {
      if (!parsed.season) {
        parsed.season = seasonCache[sheetName] || getCurrentSeasonLabel();
      }
      if (!seasonCache[sheetName] || seasonCache[sheetName] !== parsed.season) {
        seasonCache[sheetName] = parsed.season;
      }
      parsedGames.push(parsed);
    }
  }
  games = parsedGames;
  saveGameSeasonCache(seasonCache);
  // allow future dynamic growth — store in session for quick access
  sessionStorage.setItem("tspnGames", JSON.stringify(games));
  if (status) {
    status.textContent = games.length > 0
      ? `Loaded ${games.length} published game sheets.`
      : "No published game sheets were found.";
  }
  return games;
};

const renderGames = () => {
  const container = document.getElementById("games-list");
  if (!container) return;
  container.innerHTML = "";

  const activeGames = getLoadedGames();
  if (activeGames.length === 0) {
    container.innerHTML = "<p>No game scorecards found. Ensure the games sheet is published to web.</p>";
    return;
  }

  activeGames.forEach((g, idx) => {
    const card = document.createElement("article");
    card.className = "card game-card";
    const title = g.name || `Game ${idx + 1}`;
    const lead = g.winner ? `${g.winner}${g.winnerScore !== "" ? ` won by ${g.winnerScore}` : ""}` : "Game summary";

    // Left section: header + summary info
    const infoSection = document.createElement("div");
    infoSection.style.cssText = "display: flex; flex-direction: column; gap: 0.5rem; flex-shrink: 0;";
    infoSection.innerHTML = `
      <div class="card-header" style="flex-direction: column; align-items: flex-start; gap: 0.5rem;">
        <div>
          <div class="card-kicker">${title}</div>
          <h3 class="card-title" style="margin: 0;">${lead}</h3>
        </div>
      </div>
      <div style="font-size: 0.8rem; color: #777; text-transform: uppercase; letter-spacing: 0.14em;">
        Season ${g.season}
      </div>
      <div style="font-size: 0.85rem; color: #666;">
        <strong>${g.playerCount}</strong> players
      </div>
    `;
    card.appendChild(infoSection);

    // Middle section: player list
    const playerNames = g.rows.map((row) => extractGamePlayerName(row)).filter(Boolean);
    if (playerNames.length > 0) {
      const playersList = document.createElement("ul");
      playersList.className = "game-players";
      playerNames.forEach((nm) => {
        const li = document.createElement("li");
        li.className = "player-pill";
        li.textContent = formatPlayerDisplayName(nm);
        playersList.appendChild(li);
      });
      if (playersList.children.length > 0) {
        card.appendChild(playersList);
      }
    }

    // Right section: table
    const wrap = document.createElement("div");
    wrap.className = "table-wrap";
    const table = document.createElement("table");
    table.className = "stats-table game-table";
    const thead = document.createElement("thead");
    const headerRow = document.createElement("tr");
    const filteredHeader = g.header.filter((h) => !/winner(_|\s)?(index|score)?/i.test(h));
    filteredHeader.forEach((h) => {
      const th = document.createElement("th");
      th.textContent = h;
      headerRow.appendChild(th);
    });
    thead.appendChild(headerRow);
    table.appendChild(thead);

    const tbody = document.createElement("tbody");
    g.rows.forEach((row) => {
      const tr = document.createElement("tr");
      filteredHeader.forEach((h) => {
        const key = h.toLowerCase().replace(/\s+/g, "_");
        const td = document.createElement("td");
        const value = row[key] !== undefined && row[key] !== null ? row[key] : "";
        td.textContent = typeof value === "number" ? formatOptionalNumber(value) : formatPlayerDisplayName(String(value));
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    wrap.appendChild(table);
    card.appendChild(wrap);
    container.appendChild(card);
  });
};

const seasonLabelToSortValue = (label) => {
  const text = String(label ?? "").trim();
  const match = text.match(/^(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{4})$/i);
  if (!match) {
    return Number.MAX_SAFE_INTEGER;
  }
  const monthIndex = SEASON_MONTHS.findIndex((month) => month.toLowerCase() === match[1].toLowerCase());
  if (monthIndex === -1) {
    return Number.MAX_SAFE_INTEGER;
  }
  return new Date(Number(match[2]), monthIndex, 1).getTime();
};

const createSeasonBucket = (label) => ({
  label,
  games: [],
  gameSummaries: [],
  players: new Map(),
});

const readSeasonNumber = (row, patterns) => {
  const entry = Object.entries(row).find(([key]) => patterns.some((pattern) => pattern.test(key)));
  if (!entry) {
    return 0;
  }
  const value = Number(entry[1]);
  return Number.isFinite(value) ? value : 0;
};

const extractNrrBattingStats = (row) => ({
  runs: readSeasonNumber(row, [/^runs?$/, /runs?_scored/i, /batting.*runs/i]),
  ballsFaced: readSeasonNumber(row, [/^balls?_?faced$/i, /batting.*balls/i]),
});

const calculateRunRate = (runs, balls) => {
  if (!Number.isFinite(runs) || !Number.isFinite(balls) || balls <= 0) {
    return 0;
  }
  return (runs * 6) / balls;
};

const buildCareerNrrRows = () => {
  const activeGames = getLoadedGames();
  const bucket = new Map();

  players.forEach((player) => {
    bucket.set(player.name, {
      name: player.name,
      games: new Set(),
      runsFor: 0,
      ballsFor: 0,
      runsAgainst: 0,
      ballsAgainst: 0,
    });
  });

  activeGames.forEach((game) => {
    const rows = Array.isArray(game?.rows) ? game.rows : [];
    const playerRows = rows.map((row) => {
      const name = extractGamePlayerName(row);
      const batting = extractNrrBattingStats(row);
      return { name, ...batting };
    }).filter((row) => row.name);

    playerRows.forEach((playerRow, index) => {
      if (!bucket.has(playerRow.name)) {
        bucket.set(playerRow.name, {
          name: playerRow.name,
          games: new Set(),
          runsFor: 0,
          ballsFor: 0,
          runsAgainst: 0,
          ballsAgainst: 0,
        });
      }

      const totals = bucket.get(playerRow.name);
      totals.games.add(game.name || `Game ${index + 1}`);
      totals.runsFor += playerRow.runs;
      totals.ballsFor += playerRow.ballsFaced;

      const opponents = playerRows.filter((_, opponentIndex) => opponentIndex !== index);
      const opponentRuns = opponents.reduce((sum, opponent) => sum + opponent.runs, 0);
      const opponentBalls = opponents.reduce((sum, opponent) => sum + opponent.ballsFaced, 0);
      totals.runsAgainst += opponentRuns;
      totals.ballsAgainst += opponentBalls;
    });
  });

  return [...bucket.values()]
    .map((entry) => {
      const runRateFor = calculateRunRate(entry.runsFor, entry.ballsFor);
      const runRateAgainst = calculateRunRate(entry.runsAgainst, entry.ballsAgainst);
      return {
        name: entry.name,
        games: entry.games.size,
        runsFor: entry.runsFor,
        ballsFor: entry.ballsFor,
        runRateFor,
        runsAgainst: entry.runsAgainst,
        ballsAgainst: entry.ballsAgainst,
        runRateAgainst,
        nrr: runRateFor - runRateAgainst,
      };
    })
    .sort((a, b) => b.nrr - a.nrr || b.runRateFor - a.runRateFor || a.name.localeCompare(b.name));
};

const renderNrr = () => {
  const tableBody = document.querySelector("#nrr-table tbody");
  const status = document.getElementById("nrr-status");
  const cards = document.getElementById("nrr-cards");
  if (!tableBody || !status || !cards) {
    return;
  }

  const rows = buildCareerNrrRows();
  tableBody.innerHTML = "";
  cards.innerHTML = "";

  if (rows.length === 0) {
    status.textContent = "No game data available for NRR yet.";
    return;
  }

  status.textContent = "Live NRR from the latest synced game sheets.";

  rows.forEach((row) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${formatPlayerDisplayName(row.name)}</td>
      <td>${row.games}</td>
      <td>${row.runsFor}</td>
      <td>${row.ballsFor}</td>
      <td>${formatDecimal(row.runRateFor)}</td>
      <td>${row.runsAgainst}</td>
      <td>${row.ballsAgainst}</td>
      <td>${formatDecimal(row.runRateAgainst)}</td>
      <td>${row.nrr >= 0 ? "+" : ""}${formatDecimal(row.nrr)}</td>
    `;
    tableBody.appendChild(tr);
  });

  const leader = rows[0];
  const lowest = rows[rows.length - 1];
  const summaryCards = [
    {
      title: "Top Career NRR",
      name: formatPlayerDisplayName(leader.name),
      value: `${leader.nrr >= 0 ? "+" : ""}${formatDecimal(leader.nrr)}`,
    },
    {
      title: "Highest Run Rate",
      name: formatPlayerDisplayName([...rows].sort((a, b) => b.runRateFor - a.runRateFor)[0].name),
      value: formatDecimal([...rows].sort((a, b) => b.runRateFor - a.runRateFor)[0].runRateFor),
    },
    {
      title: "Lowest Career NRR",
      name: formatPlayerDisplayName(lowest.name),
      value: `${lowest.nrr >= 0 ? "+" : ""}${formatDecimal(lowest.nrr)}`,
    },
  ];

  summaryCards.forEach((item) => {
    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = `
      <div class="card-kicker">${item.title}</div>
      <h3 class="card-title">${item.name}</h3>
      <div class="record-value">${item.value}</div>
    `;
    cards.appendChild(card);
  });
};

const startNrrAutoRefresh = () => {
  if (nrrAutoRefreshHandle) {
    return;
  }
  nrrAutoRefreshHandle = setInterval(async () => {
    try {
      await loadGamesData();
      renderNrr();
    } catch (error) {
      console.error(error);
    }
  }, 30000);
};

const summarizeSeasonGame = (game) => {
  const rows = Array.isArray(game?.rows) ? game.rows : [];
  const playerRows = rows.map((row) => {
    const name = extractGamePlayerName(row);
    if (!name) {
      return null;
    }
    const runs = readSeasonNumber(row, [/^runs?$/, /runs?_scored/i, /batting.*runs/i]);
    const wickets = readSeasonNumber(row, [/^wickets?$/, /^wkts?$/, /wickets?_taken/i]);
    return { name, runs, wickets };
  }).filter(Boolean);

  const topRuns = [...playerRows].sort((a, b) => b.runs - a.runs || a.name.localeCompare(b.name))[0] || null;
  const topWickets = [...playerRows].sort((a, b) => b.wickets - a.wickets || a.name.localeCompare(b.name))[0] || null;
  const totalRuns = playerRows.reduce((sum, entry) => sum + entry.runs, 0);
  const totalWickets = playerRows.reduce((sum, entry) => sum + entry.wickets, 0);

  return {
    name: game?.name || "Game",
    season: game?.season || DEFAULT_SEASON_LABEL,
    playerCount: game?.playerCount || playerRows.length,
    winner: game?.winner || "",
    winnerScore: game?.winnerScore || "",
    totalRuns,
    totalWickets,
    topRuns,
    topWickets,
  };
};

const accumulateSeasonPlayer = (bucket, gameName, row) => {
  const playerName = extractGamePlayerName(row);
  if (!playerName) {
    return;
  }

  if (!bucket.players.has(playerName)) {
    bucket.players.set(playerName, {
      name: playerName,
      games: new Set(),
      runs: 0,
      wickets: 0,
      innings: 0,
      ballsFaced: 0,
      ballsBowled: 0,
      runsGiven: 0,
      halfCenturies: 0,
      centuries: 0,
    });
  }

  const player = bucket.players.get(playerName);
  player.games.add(gameName);

  player.runs += readSeasonNumber(row, [/^runs?$/, /runs?_scored/i, /batting.*runs/i]);
  player.wickets += readSeasonNumber(row, [/^wickets?$/, /^wkts?$/, /wickets?_taken/i]);
  player.innings += readSeasonNumber(row, [/^innings?$/i]);
  player.ballsFaced += readSeasonNumber(row, [/^balls?_?faced$/i, /batting.*balls/i]);
  player.ballsBowled += readSeasonNumber(row, [/^balls?_?bowled$/i, /bowled/i]);
  player.runsGiven += readSeasonNumber(row, [/^runs?_?given$/i, /runs?_conceded/i, /economy_runs/i]);
  player.halfCenturies += readSeasonNumber(row, [/^half.?centur/i]);
  player.centuries += readSeasonNumber(row, [/^centur/i]);
};

const buildSeasonSummaries = () => {
  const seasonBuckets = new Map();
  const activeGames = getLoadedGames();

  activeGames.forEach((game) => {
    const seasonLabel = game.season || DEFAULT_SEASON_LABEL;
    if (!seasonBuckets.has(seasonLabel)) {
      seasonBuckets.set(seasonLabel, createSeasonBucket(seasonLabel));
    }
    const bucket = seasonBuckets.get(seasonLabel);
    bucket.games.push(game);
    bucket.gameSummaries.push(summarizeSeasonGame(game));
    game.rows.forEach((row) => accumulateSeasonPlayer(bucket, game.name || seasonLabel, row));
  });

  return [...seasonBuckets.values()]
    .sort((a, b) => seasonLabelToSortValue(a.label) - seasonLabelToSortValue(b.label))
    .map((bucket) => {
      const playersList = [...bucket.players.values()].map((player) => {
        const innings = player.innings > 0 ? player.innings : player.games.size || 0;
        const average = innings > 0 ? player.runs / innings : 0;
        const strikeRate = player.ballsFaced > 0 ? (player.runs / player.ballsFaced) * 100 : 0;
        const economy = player.ballsBowled > 0 ? (player.runsGiven / player.ballsBowled) * 6 : 0;
        return {
          ...player,
          gamesPlayed: player.games.size,
          innings,
          average,
          strikeRate,
          economy,
        };
      }).sort((a, b) => b.runs - a.runs || b.wickets - a.wickets || a.name.localeCompare(b.name));

      const orangeCap = playersList[0]?.name || "-";
      const purpleCap = [...playersList].sort((a, b) => b.wickets - a.wickets || b.runs - a.runs || a.name.localeCompare(b.name))[0]?.name || "-";
      const topRunPlayer = playersList[0] || null;
      const topWicketPlayer = [...playersList].sort((a, b) => b.wickets - a.wickets || b.runs - a.runs || a.name.localeCompare(b.name))[0] || null;
      const mostActivePlayer = [...playersList].sort((a, b) => b.gamesPlayed - a.gamesPlayed || b.runs - a.runs || a.name.localeCompare(b.name))[0] || null;
      const bestAveragePlayer = [...playersList].sort((a, b) => b.average - a.average || b.runs - a.runs || a.name.localeCompare(b.name))[0] || null;
      const totalRuns = playersList.reduce((sum, player) => sum + player.runs, 0);
      const totalWickets = playersList.reduce((sum, player) => sum + player.wickets, 0);
      const averageRunsPerGame = bucket.games.length > 0 ? totalRuns / bucket.games.length : 0;
      const highestScoringGame = [...bucket.gameSummaries].sort((a, b) => b.totalRuns - a.totalRuns || b.totalWickets - a.totalWickets)[0] || null;

      return {
        label: bucket.label,
        games: bucket.games,
        gameSummaries: bucket.gameSummaries,
        players: playersList,
        orangeCap,
        purpleCap,
        topRunPlayer,
        topWicketPlayer,
        mostActivePlayer,
        bestAveragePlayer,
        totalRuns,
        totalWickets,
        averageRunsPerGame,
        highestScoringGame,
      };
    });
};

const createEmptySeasonSummary = (label) => ({
  label,
  games: [],
  gameSummaries: [],
  players: [],
  orangeCap: "-",
  purpleCap: "-",
  topRunPlayer: null,
  topWicketPlayer: null,
  mostActivePlayer: null,
  bestAveragePlayer: null,
  totalRuns: 0,
  totalWickets: 0,
  averageRunsPerGame: 0,
  highestScoringGame: null,
});

const withHardcodedSeasons = (seasons) => {
  const next = Array.isArray(seasons) ? [...seasons] : [];
  const hardcodedLabels = ["June 2026"];

  hardcodedLabels.forEach((label) => {
    if (!next.some((season) => season.label === label)) {
      next.push(createEmptySeasonSummary(label));
    }
  });

  return next.sort((a, b) => seasonLabelToSortValue(a.label) - seasonLabelToSortValue(b.label));
};

const renderSeasons = () => {
  const container = document.getElementById("seasons-list");
  const status = document.getElementById("seasons-status");
  if (!container) {
    return;
  }

  const seasons = withHardcodedSeasons(buildSeasonSummaries());
  container.innerHTML = "";

  if (status) {
    status.textContent = `Loaded ${seasons.length} season${seasons.length === 1 ? "" : "s"}.`;
  }

  if (seasons.length === 0) {
    container.innerHTML = "<p>No season data found. Publish at least one game sheet first.</p>";
    return;
  }

  seasons.forEach((season, index) => {
    const card = document.createElement("article");
    card.className = "card season-card";
    card.style.animationDelay = `${index * 0.05}s`;

    const topPlayers = season.players.slice(0, 6).map((player) => `<li class="player-pill">${formatPlayerDisplayName(player.name)}</li>`).join("");
    const gameRows = season.gameSummaries.map((game) => `
      <article class="season-game-item">
        <div class="season-game-title-row">
          <div>
            <div class="card-kicker">${game.name}</div>
            <h4 class="season-game-title">${game.winner ? `${game.winner}${game.winnerScore ? ` won by ${game.winnerScore}` : ""}` : "Game summary"}</h4>
          </div>
          <div class="season-game-badges">
            <span class="pill">${game.playerCount} players</span>
            <span class="pill">${game.totalRuns} runs</span>
            <span class="pill">${game.totalWickets} wickets</span>
          </div>
        </div>
        <div class="season-game-meta">
          <span>${game.topRuns ? `Top scorer: ${formatPlayerDisplayName(game.topRuns.name)} (${game.topRuns.runs})` : "Top scorer: -"}</span>
          <span>${game.topWickets ? `Top wicket taker: ${formatPlayerDisplayName(game.topWickets.name)} (${game.topWickets.wickets})` : "Top wicket taker: -"}</span>
        </div>
      </article>
    `).join("");
    const rows = season.players.map((player) => `
      <tr>
        <td>${formatPlayerDisplayName(player.name)}</td>
        <td>${player.gamesPlayed}</td>
        <td>${player.runs}</td>
        <td>${player.wickets}</td>
        <td>${formatDecimal(player.average)}</td>
        <td>${formatDecimal(player.strikeRate)}</td>
        <td>${formatDecimal(player.economy)}</td>
      </tr>
    `).join("");

    card.innerHTML = `
      <div class="season-header">
        <div>
          <div class="card-kicker">Season</div>
          <h3 class="card-title">${season.label}</h3>
        </div>
        <div class="season-caps">
          <span class="pill">Orange cap: ${formatPlayerDisplayName(season.orangeCap)}</span>
          <span class="pill">Purple cap: ${formatPlayerDisplayName(season.purpleCap)}</span>
        </div>
      </div>
      <div class="season-meta">
        <div class="strip-item"><span>Games</span><span>${season.games.length}</span></div>
        <div class="strip-item"><span>Players</span><span>${season.players.length}</span></div>
        <div class="strip-item"><span>Total runs</span><span>${season.totalRuns}</span></div>
        <div class="strip-item"><span>Total wickets</span><span>${season.totalWickets}</span></div>
        <div class="strip-item"><span>Runs / game</span><span>${formatDecimal(season.averageRunsPerGame)}</span></div>
      </div>
      <div class="season-highlights">
        <div class="season-highlight"><span>Top run scorer</span><strong>${season.topRunPlayer ? formatPlayerDisplayName(season.topRunPlayer.name) : "-"}</strong></div>
        <div class="season-highlight"><span>Top wicket taker</span><strong>${season.topWicketPlayer ? formatPlayerDisplayName(season.topWicketPlayer.name) : "-"}</strong></div>
        <div class="season-highlight"><span>Most active player</span><strong>${season.mostActivePlayer ? formatPlayerDisplayName(season.mostActivePlayer.name) : "-"}</strong></div>
        <div class="season-highlight"><span>Best batting avg</span><strong>${season.bestAveragePlayer ? `${formatPlayerDisplayName(season.bestAveragePlayer.name)} (${formatDecimal(season.bestAveragePlayer.average)})` : "-"}</strong></div>
        <div class="season-highlight"><span>Highest scoring game</span><strong>${season.highestScoringGame ? `${season.highestScoringGame.name} (${season.highestScoringGame.totalRuns} runs)` : "-"}</strong></div>
      </div>
      <div class="season-top">
        <div class="card-kicker">Top players</div>
        <ul class="game-players">${topPlayers}</ul>
      </div>
      <details class="season-games" ${season.label === DEFAULT_SEASON_LABEL ? "open" : ""}>
        <summary>Games in ${season.label} (${season.games.length})</summary>
        <div class="season-games-list">${gameRows}</div>
      </details>
      <div class="table-wrap season-table-wrap">
        <table class="stats-table season-table">
          <thead>
            <tr>
              <th>Player</th>
              <th>Games</th>
              <th>Runs</th>
              <th>Wickets</th>
              <th>Average</th>
              <th>Strike rate</th>
              <th>Economy</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
        </table>
      </div>
    `;

    container.appendChild(card);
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

const initTheme = () => {
  const saved = localStorage.getItem(THEME_STORAGE_KEY);
  if (saved === "espn") {
    document.documentElement.setAttribute("data-theme", "espn");
  }
};

const setupThemeToggle = () => {
  const btn = document.getElementById("themeToggle");
  if (!btn) return;
  const updateIcon = () => {
    const isEspn = document.documentElement.getAttribute("data-theme") === "espn";
    btn.textContent = isEspn ? "☀️" : "🌙";
  };
  btn.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme");
    if (current === "espn") {
      document.documentElement.removeAttribute("data-theme");
      localStorage.setItem(THEME_STORAGE_KEY, "light");
    } else {
      document.documentElement.setAttribute("data-theme", "espn");
      localStorage.setItem(THEME_STORAGE_KEY, "espn");
    }
    updateIcon();
  });
  updateIcon();
};

// --- IPL Equivalents: matching engine ---
let iplPlayersCache = null;

const loadIplPlayers = async () => {
  if (iplPlayersCache) return iplPlayersCache;
  try {
    const res = await fetch("ipl-players.json");
    if (!res.ok) throw new Error(`Failed to load IPL data (${res.status})`);
    iplPlayersCache = await res.json();
    return iplPlayersCache;
  } catch (error) {
    console.warn("Could not load IPL players:", error);
    return [];
  }
};

const capitalize = (s) => s ? s.charAt(0).toUpperCase() + s.slice(1) : "";

const detectRole = (player) => {
  const bowlingWorkload = player.ballsBowled || 0;
  const battingWorkload = player.ballsFaced || 0;
  if (bowlingWorkload >= 24 && battingWorkload >= 20) return "all-rounder";
  if (bowlingWorkload >= 24) return "bowler";
  return "batter";
};

const computeSimilarity = (tspnPlayer, iplPlayers, roleOverride) => {
  const stats = ["runs", "average", "strikeRate", "wickets", "economy"];
  const logStats = ["runs", "wickets"];

  const transform = (value, stat) => {
    const v = value || 0;
    return logStats.includes(stat) && v > 0 ? Math.log1p(v) : v;
  };

  const mean = {};
  const std = {};
  for (const stat of stats) {
    const values = iplPlayers.map((p) => transform(p[stat], stat));
    const finite = values.filter((v) => Number.isFinite(v));
    const m = finite.reduce((s, v) => s + v, 0) / (finite.length || 1);
    const variance = finite.reduce((s, v) => s + (v - m) ** 2, 0) / (finite.length || 1);
    mean[stat] = m;
    std[stat] = Math.sqrt(variance) || 1;
  }

  const normalize = (value, stat) => {
    const z = (transform(value, stat) - mean[stat]) / std[stat];
    return Math.max(-3, Math.min(3, z));
  };

  const tspnNorm = {};
  for (const stat of stats) tspnNorm[stat] = normalize(tspnPlayer[stat], stat);

  const role = roleOverride || detectRole(tspnPlayer);
  const weights = (() => {
    if (role === "batter") return { runs: 0.35, average: 0.35, strikeRate: 0.3, wickets: 0, economy: 0 };
    if (role === "bowler") return { runs: 0, average: 0, strikeRate: 0, wickets: 0.5, economy: 0.5 };
    return { runs: 0.2, average: 0.2, strikeRate: 0.2, wickets: 0.2, economy: 0.2 };
  })();

  const scored = iplPlayers
    .map((ipl) => {
      let dist = 0;
      for (const stat of stats) {
        const diff = tspnNorm[stat] - normalize(ipl[stat] || 0, stat);
        dist += weights[stat] * diff * diff;
      }
      const d = Math.sqrt(dist);
      return { player: ipl, distance: d, similarity: 1 / (1 + d) };
    })
    .sort((a, b) => a.distance - b.distance);

  return scored.slice(0, 3);
};

const findEquivalent = async (tspnPlayer, roleOverride) => {
  const iplPlayers = await loadIplPlayers();
  if (!iplPlayers.length) return [];
  return computeSimilarity(tspnPlayer, iplPlayers, roleOverride);
};

const buildEquivRows = (tspnPlayer, results) => {
  const rows = [
    { label: "Runs", key: "runs", better: "higher" },
    { label: "Average", key: "average", better: "higher" },
    { label: "Strike rate", key: "strikeRate", better: "higher" },
    { label: "Wickets", key: "wickets", better: "higher" },
    { label: "Economy", key: "economy", better: "lower" },
  ];
  return rows.map((row) => {
    const tspnVal = tspnPlayer[row.key] || 0;
    const iplVal = results.player[row.key] || 0;
    return { label: row.label, tspn: tspnVal, ipl: iplVal };
  });
};

const appendEquivCard = (tspnPlayer, result, container) => {
  const card = document.createElement("div");
  card.className = "equiv-card";

  const header = document.createElement("div");
  header.className = "equiv-card-header";
  header.innerHTML = `
    <strong>${result.player.name}</strong>
    <span class="pill">${(result.similarity * 100).toFixed(0)}% match</span>
  `;
  card.appendChild(header);

  const tag = document.createElement("div");
  tag.className = "equiv-role-tag";
  tag.textContent = capitalize(result.player.role || detectRole(result.player));
  card.appendChild(tag);

  const rows = buildEquivRows(tspnPlayer, result);
  rows.forEach((r) => {
    const bar = document.createElement("div");
    bar.className = "equiv-bar-row";
    const total = Number(r.tspn) + Number(r.ipl) || 1;
    const pctTspn = (r.tspn / total) * 100;
    bar.innerHTML = `
      <div class="equiv-bar-label">${r.label}</div>
      <div class="equiv-bar">
        <div class="equiv-fill equiv-tspn" style="width: ${pctTspn.toFixed(1)}%"></div>
        <div class="equiv-fill equiv-ipl" style="width: ${(100 - pctTspn).toFixed(1)}%"></div>
      </div>
      <div class="equiv-bar-values">
        <span>${formatCompareValue(r.tspn)}</span>
        <span>${formatCompareValue(r.ipl)}</span>
      </div>
    `;
    card.appendChild(bar);
  });

  container.appendChild(card);
};

const renderEquivCard = (tspnPlayer, container) => {
  if (!container) return;
  const role = detectRole(tspnPlayer);

  if (role === "all-rounder") {
    container.innerHTML = '<p style="color: #999; padding: 1rem;">Loading equivalents...</p>';
    Promise.all([
      findEquivalent(tspnPlayer, "batter"),
      findEquivalent(tspnPlayer, "bowler"),
    ]).then(([batResults, bowlResults]) => {
      container.innerHTML = "";
      if (!batResults.length && !bowlResults.length) {
        container.innerHTML = '<p style="color: #999; padding: 1rem;">No IPL equivalents found.</p>';
        return;
      }
      if (batResults.length) {
        const h = document.createElement("h4");
        h.style.cssText = "margin: 0.5rem 0 0.3rem; font-size: 1rem;";
        h.textContent = "Batting equivalent";
        container.appendChild(h);
        appendEquivCard(tspnPlayer, batResults[0], container);
      }
      if (bowlResults.length) {
        const h = document.createElement("h4");
        h.style.cssText = "margin: 0.5rem 0 0.3rem; font-size: 1rem;";
        h.textContent = "Bowling equivalent";
        container.appendChild(h);
        appendEquivCard(tspnPlayer, bowlResults[0], container);
      }
    });
    return;
  }

  container.innerHTML = '<p style="color: #999; padding: 1rem;">Loading equivalents...</p>';
  findEquivalent(tspnPlayer).then((results) => {
    if (!results.length) {
      container.innerHTML = '<p style="color: #999; padding: 1rem;">No IPL equivalents found.</p>';
      return;
    }
    container.innerHTML = "";
    const heading = document.createElement("h4");
    heading.style.cssText = "margin: 0 0 0.5rem; font-size: 1.1rem;";
    heading.textContent = "IPL equivalents";
    container.appendChild(heading);

    results.forEach((result) => {
      appendEquivCard(tspnPlayer, result, container);
    });
  });
};

const renderEquivalents = async () => {
  const container = document.getElementById("equivalents-container");
  const status = document.getElementById("equivalents-status");
  if (!container) return;
  container.innerHTML = "";
  if (status) status.textContent = "Finding IPL equivalents for all players...";

  const iplPlayers = await loadIplPlayers();
  if (!iplPlayers.length) {
    container.innerHTML = '<p>Could not load IPL player data.</p>';
    if (status) status.textContent = "Failed to load IPL data.";
    return;
  }

  const table = document.createElement("table");
  table.className = "stats-table equiv-table";

  const thead = document.createElement("thead");
  thead.innerHTML = `
    <tr>
      <th>TSPN Player</th>
      <th>Role</th>
      <th>Eq. Type</th>
      <th>IPL Equivalent</th>
      <th>IPL Role</th>
      <th>Match</th>
      <th>Runs</th>
      <th>Avg</th>
      <th>SR</th>
      <th>Wkts</th>
      <th>Econ</th>
    </tr>
  `;
  table.appendChild(thead);

  const makeRow = (player, result, eqType) => {
    const tr = document.createElement("tr");
    if (result) {
      tr.innerHTML = `
        <td><strong>${formatPlayerDisplayName(player.name)}</strong></td>
        <td>${capitalize(detectRole(player))}</td>
        <td><span class="pill pill-sm">${eqType}</span></td>
        <td>${result.player.name}</td>
        <td>${capitalize(result.player.role || detectRole(result.player))}</td>
        <td>${(result.similarity * 100).toFixed(0)}%</td>
        <td>${result.player.runs}</td>
        <td>${formatDecimal(result.player.average)}</td>
        <td>${formatDecimal(result.player.strikeRate)}</td>
        <td>${result.player.wickets}</td>
        <td>${formatDecimal(result.player.economy)}</td>
      `;
    } else {
      tr.innerHTML = `
        <td><strong>${formatPlayerDisplayName(player.name)}</strong></td>
        <td>${capitalize(detectRole(player))}</td>
        <td>${eqType}</td>
        <td colspan="8" style="color: #999;">No match found</td>
      `;
    }
    return tr;
  };

  const tbody = document.createElement("tbody");
  for (const player of players) {
    const role = detectRole(player);
    if (role === "all-rounder") {
      const batResult = computeSimilarity(player, iplPlayers, "batter");
      const bowlResult = computeSimilarity(player, iplPlayers, "bowler");
      tbody.appendChild(makeRow(player, batResult[0], "BAT"));
      tbody.appendChild(makeRow(player, bowlResult[0], "BWL"));
    } else {
      const results = computeSimilarity(player, iplPlayers);
      tbody.appendChild(makeRow(player, results[0], "—"));
    }
  }
  table.appendChild(tbody);
  container.appendChild(table);
  if (status) status.textContent = `Showing IPL equivalents for ${players.length} players.`;
};

// --- The Oracle: AI-powered TSPN Q&A ---
const oracleState = {
  messages: [],
  isLoading: false,
};

const buildOracleContext = () => {
  let ctx = `TSPN Cricinfo player stats (current season):\n`;
  for (const p of players) {
    ctx += `- ${p.name}: ${p.runs} runs in ${p.innings} inns, avg ${p.average}, SR ${p.strikeRate}, ${p.wickets} wkts, econ ${p.economy}\n`;
  }
  if (games && games.length) {
    ctx += `\nGame results:\n`;
    for (const g of games.slice(0, 20)) {
      const header = g.header || [];
      const rows = g.rows || [];
      const dateIdx = header.findIndex((h) => /date/i.test(h));
      const date = dateIdx >= 0 ? rows[0]?.[dateIdx] || "" : "";
      ctx += `\nMatch ${g.sheetName || ""} (${date}):\n`;
      for (const row of rows.slice(0, 8)) {
        const cells = row.map ? row.map((c) => String(c || "")) : row;
        ctx += `  ${cells.slice(0, 5).join(" | ")}\n`;
      }
    }
  }
  return ctx;
};

const askOracle = async (question) => {
  if (!GROQ_API_KEY) throw new Error("Missing Groq API key.");
  const context = buildOracleContext();
  const payload = {
    model: "llama-3.3-70b-versatile",
    temperature: 0.3,
    messages: [
      {
        role: "system",
        content: "You are The Oracle, an expert cricket analyst for TSPN Cricinfo. Answer questions concisely based ONLY on the provided player stats and game data. Use specific numbers. If the data doesn't contain enough info, say so. Keep responses under 4 paragraphs.",
      },
      {
        role: "user",
        content: `Here is the current TSPN data:\n\n${context}\n\nQuestion: ${question}`,
      },
    ],
  };

  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${GROQ_API_KEY}` },
    body: JSON.stringify(payload),
  });

  let data;
  try { data = await response.json(); } catch { throw new Error("Groq returned non-JSON."); }
  if (!response.ok) {
    const detail = data?.error?.message || data?.error || response.statusText;
    throw new Error(`Groq error (${response.status}): ${detail}`);
  }
  return data?.choices?.[0]?.message?.content || "No response.";
};

const initOracle = () => {
  const input = document.getElementById("oracle-input");
  const send = document.getElementById("oracle-send");
  const messages = document.getElementById("oracle-messages");
  if (!input || !send || !messages) return;

  const addMessage = (text, role) => {
    const div = document.createElement("div");
    div.className = `oracle-message ${role === "user" ? "user" : "bot"}`;
    div.innerHTML =
      role === "user"
        ? `<div class="oracle-avatar">U</div><div class="oracle-bubble">${text.replace(/</g, "&lt;").replace(/>/g, "&gt;")}</div>`
        : `<div class="oracle-avatar">🔮</div><div class="oracle-bubble">${text.replace(/</g, "&lt;").replace(/>/g, "&gt;")}</div>`;
    messages.appendChild(div);
    messages.scrollTop = messages.scrollHeight;
  };

  const showTyping = () => {
    const div = document.createElement("div");
    div.className = "oracle-message bot";
    div.id = "oracle-typing";
    div.innerHTML = '<div class="oracle-avatar">🔮</div><div class="oracle-bubble oracle-typing"><span></span><span></span><span></span></div>';
    messages.appendChild(div);
    messages.scrollTop = messages.scrollHeight;
  };

  const hideTyping = () => {
    const el = document.getElementById("oracle-typing");
    if (el) el.remove();
  };

  const handleSend = async () => {
    const q = input.value.trim();
    if (!q || oracleState.isLoading) return;
    input.value = "";
    input.style.height = "auto";
    send.disabled = true;
    send.classList.remove("has-text");
    oracleState.isLoading = true;

    addMessage(q, "user");
    showTyping();

    try {
      const answer = await askOracle(q);
      hideTyping();
      addMessage(answer, "bot");
    } catch (err) {
      hideTyping();
      addMessage(`Error: ${err.message}`, "bot");
    }

    oracleState.isLoading = false;
    send.disabled = false;
  };

  input.addEventListener("input", () => {
    input.style.height = "auto";
    input.style.height = Math.min(input.scrollHeight, 160) + "px";
    if (input.value.trim()) {
      send.classList.add("has-text");
    } else {
      send.classList.remove("has-text");
    }
  });

  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  });

  send.addEventListener("click", handleSend);
};

document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  loadStoredData();
  initAccessGate();
  setupThemeToggle();
  const page = document.body.dataset.page;

  const renderPage = () => {
    if (page === "home") {
      renderHome();
    }
    if (page === "players") {
      renderPlayers();
    }
    if (page === "records") {
      renderRecords();
    }
    if (page === "ratings") {
      renderRatings();
    }
    if (page === "simulation") {
      initSimulation();
    }
    if (page === "compare") {
      initCompare();
      renderCompare();
    }
    if (page === "games") {
      renderGames();
    }
    if (page === "seasons") {
      renderSeasons();
    }
    if (page === "profiles") {
      initProfiles();
    }
    if (page === "nrr") {
      renderNrr();
      startNrrAutoRefresh();
    }
    if (page === "equivalents") {
      renderEquivalents();
    }
    if (page === "oracle") {
      initOracle();
    }
    if (page === "timeline") {
      renderTimelinePage();
    }
  };

  const init = async () => {
    try {
      await loadSheetData();
    } catch (error) {
      console.error(error);
    }
    if (page === "home") {
      try {
        await loadGamesData();
      } catch (error) {
        console.error(error);
      }
    }
    if (page === "timeline") {
      try {
        await loadGamesData();
      } catch (error) {
        console.error(error);
      }
    }
    if (page === "ratings") {
      try {
        await refreshRatingsIfNeeded(false);
      } catch (error) {
        console.error(error);
      }
    }
    if (page === "simulation") {
      try {
        await refreshRatingsIfNeeded(false);
      } catch (error) {
        console.error(error);
      }
    }
    if (page === "games") {
      try {
        await loadGamesData();
      } catch (error) {
        console.error(error);
      }
    }
    if (page === "seasons") {
      try {
        await loadGamesData();
      } catch (error) {
        console.error(error);
      }
    }
    if (page === "nrr") {
      try {
        await loadGamesData();
      } catch (error) {
        console.error(error);
      }
    }
    renderPage();
  };

  void init();
});
