const API = "http://localhost:5000/api";
const currentSession = requireRole("admin");

const state = {
  tournaments: [],
  teams: [],
  players: [],
  matches: [],
  goals: [],
  topScorers: [],
  topAssists: [],
  pointsTable: []
};

const toast = document.getElementById("toast");
let toastTimer;

function showToast(message, isError = false) {
  if (!toast) return;
  toast.textContent = message;
  toast.style.borderColor = isError ? "rgba(255, 107, 107, 0.35)" : "rgba(67, 217, 163, 0.35)";
  toast.classList.add("visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 2800);
}

async function fetchJSON(path, options = {}) {
  const response = await fetch(`${API}${path}`, options);
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Request failed.");
  }

  return data;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatDate(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  }).format(date);
}

function renderTable(containerId, columns, rows, options = {}) {
  const container = document.getElementById(containerId);
  if (!container) return;

  if (!rows.length) {
    container.innerHTML = `<div class="empty-state">${options.emptyMessage || "No records available yet."}</div>`;
    return;
  }

  const head = columns.map((column) => `<th>${escapeHtml(column.label)}</th>`).join("");
  const body = rows
    .map((row) => {
      const cells = columns
        .map((column) => `<td>${column.render ? column.render(row) : escapeHtml(row[column.key])}</td>`)
        .join("");
      return `<tr>${cells}</tr>`;
    })
    .join("");

  container.innerHTML = `<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}

function renderRecentMatches() {
  const wrap = document.getElementById("recentMatches");
  if (!wrap) return;

  if (!state.matches.length) {
    wrap.innerHTML = `<div class="empty-state">No matches scheduled yet.</div>`;
    return;
  }

  wrap.innerHTML = state.matches
    .slice(-4)
    .reverse()
    .map(
      (match) => `
        <div class="list-item">
          <div>
            <strong>${escapeHtml(match.team1)} vs ${escapeHtml(match.team2)}</strong>
            <div class="list-item-meta">${formatDate(match.match_date)}</div>
          </div>
          <span class="list-item-meta">Match #${escapeHtml(match.id)}</span>
        </div>
      `
    )
    .join("");
}

function renderOverview() {
  document.getElementById("overviewTournaments").textContent = state.tournaments.length;
  document.getElementById("overviewTeams").textContent = state.teams.length;
  document.getElementById("overviewPlayers").textContent = state.players.length;
  document.getElementById("overviewMatches").textContent = state.matches.length;
  renderRecentMatches();
}

function buildOptions(items, placeholder, valueKey = "id", labelBuilder = (item) => item.name) {
  return [`<option value="">${escapeHtml(placeholder)}</option>`]
    .concat(items.map((item) => `<option value="${escapeHtml(item[valueKey])}">${escapeHtml(labelBuilder(item))}</option>`))
    .join("");
}

function populateDropdowns() {
  const tournamentOptions = buildOptions(state.tournaments, "Select tournament");
  document.getElementById("tournamentSelect").innerHTML = tournamentOptions;
  document.getElementById("matchTournamentSelect").innerHTML = tournamentOptions;

  const teamOptions = buildOptions(state.teams, "Select team");
  document.getElementById("teamSelect").innerHTML = teamOptions;
  document.getElementById("team1Select").innerHTML = teamOptions;
  document.getElementById("team2Select").innerHTML = teamOptions;

  const matchOptions = buildOptions(state.matches, "Select match", "id", (match) => `${match.team1} vs ${match.team2}`);
  document.getElementById("matchSelect").innerHTML = matchOptions;
  document.getElementById("liveMatchSelect").innerHTML = matchOptions;

  const playerOptions = buildOptions(state.players, "Select player");
  document.getElementById("scorerSelect").innerHTML = playerOptions;
  document.getElementById("assistSelect").innerHTML = playerOptions;
}

function renderTournamentsTable() {
  renderTable(
    "tournamentsTableWrap",
    [
      { label: "ID", key: "id" },
      { label: "Name", key: "name" },
      { label: "Start", render: (row) => escapeHtml(formatDate(row.start_date)) },
      { label: "End", render: (row) => escapeHtml(formatDate(row.end_date)) },
      { label: "Action", render: (row) => `<button class="danger-button" onclick="deleteTournament(${Number(row.id)})">Delete</button>` }
    ],
    state.tournaments,
    { emptyMessage: "Create your first tournament to get started." }
  );
}

function renderTeamsTable() {
  const tournamentMap = new Map(state.tournaments.map((item) => [String(item.id), item.name]));
  renderTable(
    "teamsTableWrap",
    [
      { label: "ID", key: "id" },
      { label: "Team", key: "name" },
      { label: "Tournament", render: (row) => escapeHtml(tournamentMap.get(String(row.tournament_id)) || `#${row.tournament_id}`) },
      { label: "Action", render: (row) => `<button class="danger-button" onclick="deleteTeam(${Number(row.id)})">Delete</button>` }
    ],
    state.teams,
    { emptyMessage: "No teams available yet." }
  );
}

function renderPlayersTable() {
  const teamMap = new Map(state.teams.map((item) => [String(item.id), item.name]));
  renderTable(
    "playersTableWrap",
    [
      { label: "ID", key: "id" },
      { label: "Player", key: "name" },
      { label: "Team", render: (row) => escapeHtml(teamMap.get(String(row.team_id)) || `#${row.team_id}`) },
      { label: "Action", render: (row) => `<button class="danger-button" onclick="deletePlayer(${Number(row.id)})">Delete</button>` }
    ],
    state.players,
    { emptyMessage: "No players added yet." }
  );
}

function renderMatchesTable() {
  renderTable(
    "matchesTableWrap",
    [
      { label: "ID", key: "id" },
      { label: "Home", key: "team1" },
      { label: "Away", key: "team2" },
      { label: "Date", render: (row) => escapeHtml(formatDate(row.match_date)) },
      { label: "Action", render: (row) => `<button class="danger-button" onclick="deleteMatch(${Number(row.id)})">Delete</button>` }
    ],
    state.matches,
    { emptyMessage: "No matches scheduled yet." }
  );
}

function renderGoalsTable() {
  renderTable(
    "goalsTableWrap",
    [
      { label: "ID", key: "id" },
      { label: "Match", key: "match_name" },
      { label: "Scorer", key: "scorer" },
      { label: "Assist", render: (row) => escapeHtml(row.assist || "-") },
      { label: "Minute", key: "minute" },
      { label: "Action", render: (row) => `<button class="danger-button" onclick="deleteGoal(${Number(row.id)})">Delete</button>` }
    ],
    state.goals,
    { emptyMessage: "No goals have been recorded yet." }
  );
}

function renderStatsTables() {
  renderTable(
    "scorersTableWrap",
    [
      { label: "Player", key: "name" },
      { label: "Team", key: "team" },
      { label: "Goals", key: "total_goals" }
    ],
    state.topScorers,
    { emptyMessage: "Top scorers will appear once goals are recorded." }
  );

  renderTable(
    "assistsTableWrap",
    [
      { label: "Player", key: "name" },
      { label: "Team", key: "team" },
      { label: "Assists", key: "total_assists" }
    ],
    state.topAssists,
    { emptyMessage: "Top assists will appear once assists are recorded." }
  );

  renderTable(
    "pointsTableWrap",
    [
      { label: "Team", key: "name" },
      { label: "Played", key: "played" },
      { label: "W", key: "wins" },
      { label: "D", key: "draws" },
      { label: "L", key: "losses" },
      { label: "Pts", key: "points" }
    ],
    state.pointsTable,
    { emptyMessage: "Standings will appear after matches are recorded." }
  );
}

async function loadPlayersForMatch() {
  const matchId = document.getElementById("matchSelect").value;
  if (!matchId) {
    const options = `<option value="">Select player</option>`;
    document.getElementById("scorerSelect").innerHTML = options;
    document.getElementById("assistSelect").innerHTML = options;
    return;
  }

  try {
    const players = await fetchJSON(`/matches/players/${matchId}`);
    const options = buildOptions(players, "Select player");
    document.getElementById("scorerSelect").innerHTML = options;
    document.getElementById("assistSelect").innerHTML = `<option value="">No assist</option>${options.replace('<option value="">Select player</option>', "")}`;
  } catch (error) {
    showToast(error.message, true);
  }
}

async function loadLiveMatch() {
  const matchId = document.getElementById("liveMatchSelect").value;
  if (!matchId) {
    document.getElementById("liveScore").textContent = "Select a match to see the scoreline.";
    return;
  }

  try {
    const data = await fetchJSON(`/matches/live/${matchId}`);
    const homeScore = data?.team1_score ?? 0;
    const awayScore = data?.team2_score ?? 0;
    document.getElementById("liveScore").textContent = `${data.team1} ${homeScore} - ${awayScore} ${data.team2}`;
  } catch (error) {
    showToast(error.message, true);
  }
}

async function refreshCollections() {
  const [tournaments, teams, players, matches, goals, topScorers, topAssists, pointsTable] = await Promise.all([
    fetchJSON("/tournaments"),
    fetchJSON("/teams"),
    fetchJSON("/players"),
    fetchJSON("/matches/all"),
    fetchJSON("/goals"),
    fetchJSON("/stats/topscorers"),
    fetchJSON("/stats/topassists"),
    fetchJSON("/stats/pointstable")
  ]);

  state.tournaments = tournaments;
  state.teams = teams;
  state.players = players;
  state.matches = matches;
  state.goals = goals;
  state.topScorers = topScorers;
  state.topAssists = topAssists;
  state.pointsTable = pointsTable;

  populateDropdowns();
  renderOverview();
  renderTournamentsTable();
  renderTeamsTable();
  renderPlayersTable();
  renderMatchesTable();
  renderGoalsTable();
  renderStatsTables();
}

async function refreshAll(message) {
  try {
    await refreshCollections();
    if (message) showToast(message);
  } catch (error) {
    showToast(error.message || "Unable to load dashboard data.", true);
  }
}

function resetFields(ids) {
  ids.forEach((id) => {
    const element = document.getElementById(id);
    if (element) element.value = "";
  });
}

async function createTournament() {
  const payload = {
    name: document.getElementById("tournamentName").value.trim(),
    start_date: document.getElementById("startDate").value,
    end_date: document.getElementById("endDate").value
  };

  if (!payload.name || !payload.start_date || !payload.end_date) {
    showToast("Please complete all tournament fields.", true);
    return;
  }

  try {
    const data = await fetchJSON("/create-tournament", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    resetFields(["tournamentName", "startDate", "endDate"]);
    await refreshAll(data.message || "Tournament created.");
  } catch (error) {
    showToast(error.message, true);
  }
}

async function createTeam() {
  const payload = {
    name: document.getElementById("teamName").value.trim(),
    tournament_id: document.getElementById("tournamentSelect").value
  };

  if (!payload.name || !payload.tournament_id) {
    showToast("Please provide a team name and tournament.", true);
    return;
  }

  try {
    const data = await fetchJSON("/create-team", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    resetFields(["teamName", "tournamentSelect"]);
    await refreshAll(data.message || "Team created.");
  } catch (error) {
    showToast(error.message, true);
  }
}

async function createPlayer() {
  const payload = {
    name: document.getElementById("playerName").value.trim(),
    team_id: document.getElementById("teamSelect").value
  };

  if (!payload.name || !payload.team_id) {
    showToast("Please provide a player name and team.", true);
    return;
  }

  try {
    const data = await fetchJSON("/create-player", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    resetFields(["playerName", "teamSelect"]);
    await refreshAll(data.message || "Player added.");
  } catch (error) {
    showToast(error.message, true);
  }
}

async function createMatch() {
  const payload = {
    team1_id: document.getElementById("team1Select").value,
    team2_id: document.getElementById("team2Select").value,
    tournament_id: document.getElementById("matchTournamentSelect").value,
    match_date: document.getElementById("matchDate").value
  };

  if (!payload.team1_id || !payload.team2_id || !payload.tournament_id || !payload.match_date) {
    showToast("Please complete all match fields.", true);
    return;
  }

  if (payload.team1_id === payload.team2_id) {
    showToast("Home and away teams must be different.", true);
    return;
  }

  try {
    const data = await fetchJSON("/matches/create-match", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    resetFields(["team1Select", "team2Select", "matchTournamentSelect", "matchDate"]);
    await refreshAll(data.message || "Match created.");
  } catch (error) {
    showToast(error.message, true);
  }
}

async function addGoal() {
  const payload = {
    match_id: document.getElementById("matchSelect").value,
    scorer_id: document.getElementById("scorerSelect").value,
    assist_id: document.getElementById("assistSelect").value || null,
    minute: document.getElementById("minute").value
  };

  if (!payload.match_id || !payload.scorer_id || !payload.minute) {
    showToast("Please choose the match, scorer, and minute.", true);
    return;
  }

  try {
    const data = await fetchJSON("/add-goal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    resetFields(["minute", "assistSelect"]);
    await refreshAll(data.message || "Goal recorded.");
    await loadPlayersForMatch();
  } catch (error) {
    showToast(error.message, true);
  }
}

async function deleteTournament(id) {
  try {
    const data = await fetchJSON(`/delete-tournament/${id}`, { method: "DELETE" });
    await refreshAll(data.message || "Tournament deleted.");
  } catch (error) {
    showToast(error.message, true);
  }
}

async function deleteTeam(id) {
  try {
    const data = await fetchJSON(`/delete-team/${id}`, { method: "DELETE" });
    await refreshAll(data.message || "Team deleted.");
  } catch (error) {
    showToast(error.message, true);
  }
}

async function deletePlayer(id) {
  try {
    const data = await fetchJSON(`/delete-player/${id}`, { method: "DELETE" });
    await refreshAll(data.message || "Player deleted.");
  } catch (error) {
    showToast(error.message, true);
  }
}

async function deleteMatch(id) {
  try {
    const data = await fetchJSON(`/matches/delete-match/${id}`, { method: "DELETE" });
    await refreshAll(data.message || "Match deleted.");
  } catch (error) {
    showToast(error.message, true);
  }
}

async function deleteGoal(id) {
  try {
    const data = await fetchJSON(`/delete-goal/${id}`, { method: "DELETE" });
    await refreshAll(data.message || "Goal deleted.");
  } catch (error) {
    showToast(error.message, true);
  }
}

function showSection(sectionId) {
  document.querySelectorAll(".section").forEach((section) => {
    section.classList.toggle("active", section.id === sectionId);
  });

  document.querySelectorAll(".nav-button").forEach((button) => {
    button.classList.toggle("active", button.dataset.section === sectionId);
  });
}

function bindNavigation() {
  document.querySelectorAll(".nav-button").forEach((button) => {
    button.addEventListener("click", () => showSection(button.dataset.section));
  });

  document.querySelectorAll("[data-jump]").forEach((button) => {
    button.addEventListener("click", () => showSection(button.dataset.jump));
  });
}

function bindActions() {
  document.getElementById("createTournamentButton").addEventListener("click", createTournament);
  document.getElementById("createTeamButton").addEventListener("click", createTeam);
  document.getElementById("createPlayerButton").addEventListener("click", createPlayer);
  document.getElementById("createMatchButton").addEventListener("click", createMatch);
  document.getElementById("addGoalButton").addEventListener("click", addGoal);
  document.getElementById("refreshOverview").addEventListener("click", () => refreshAll("Dashboard refreshed."));
  document.getElementById("reloadTournaments").addEventListener("click", () => refreshAll("Tournaments reloaded."));
  document.getElementById("reloadTeams").addEventListener("click", () => refreshAll("Teams reloaded."));
  document.getElementById("reloadPlayers").addEventListener("click", () => refreshAll("Players reloaded."));
  document.getElementById("reloadMatches").addEventListener("click", () => refreshAll("Matches reloaded."));
  document.getElementById("reloadGoals").addEventListener("click", () => refreshAll("Goals reloaded."));
  document.getElementById("reloadStats").addEventListener("click", () => refreshAll("Statistics refreshed."));
  document.getElementById("matchSelect").addEventListener("change", loadPlayersForMatch);
  document.getElementById("liveScoreButton").addEventListener("click", loadLiveMatch);
  document.getElementById("logoutButton").addEventListener("click", logout);
}

window.deleteTournament = deleteTournament;
window.deleteTeam = deleteTeam;
window.deletePlayer = deletePlayer;
window.deleteMatch = deleteMatch;
window.deleteGoal = deleteGoal;

window.addEventListener("DOMContentLoaded", async () => {
  bindNavigation();
  bindActions();
  showSection("overview");
  await refreshAll();
});
