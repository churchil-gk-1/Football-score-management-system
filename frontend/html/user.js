const API = "http://localhost:5000/api";
const currentSession = requireRole("user");

const viewerState = {
  tournaments: [],
  teams: [],
  matches: [],
  goals: [],
  scorers: [],
  assists: [],
  points: []
};

const viewerToast = document.getElementById("viewerToast");
let viewerToastTimer;

function showViewerToast(message, isError = false) {
  if (!viewerToast) return;
  viewerToast.textContent = message;
  viewerToast.style.borderColor = isError ? "rgba(255, 107, 107, 0.35)" : "rgba(67, 217, 163, 0.35)";
  viewerToast.classList.add("visible");
  window.clearTimeout(viewerToastTimer);
  viewerToastTimer = window.setTimeout(() => viewerToast.classList.remove("visible"), 2800);
}

async function viewerFetchJSON(path) {
  const response = await fetch(`${API}${path}`);
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Request failed.");
  }

  return data;
}

function viewerEscapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function viewerFormatDate(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  }).format(date);
}

function viewerRenderTable(containerId, columns, rows, emptyMessage) {
  const container = document.getElementById(containerId);
  if (!container) return;

  if (!rows.length) {
    container.innerHTML = `<div class="empty-state">${emptyMessage}</div>`;
    return;
  }

  const head = columns.map((column) => `<th>${viewerEscapeHtml(column.label)}</th>`).join("");
  const body = rows
    .map((row) => {
      const cells = columns
        .map((column) => `<td>${column.render ? column.render(row) : viewerEscapeHtml(row[column.key])}</td>`)
        .join("");
      return `<tr>${cells}</tr>`;
    })
    .join("");

  container.innerHTML = `<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}

function showSection(sectionId) {
  document.querySelectorAll(".section").forEach((section) => {
    section.classList.toggle("active", section.id === sectionId);
  });

  document.querySelectorAll(".nav-button").forEach((button) => {
    button.classList.toggle("active", button.dataset.section === sectionId);
  });
}

function renderViewerOverview() {
  document.getElementById("viewerOverviewTournaments").textContent = viewerState.tournaments.length;
  document.getElementById("viewerOverviewTeams").textContent = viewerState.teams.length;
  document.getElementById("viewerOverviewMatches").textContent = viewerState.matches.length;
  document.getElementById("viewerOverviewGoals").textContent = viewerState.goals.length;

  const recentMatches = document.getElementById("viewerRecentMatches");
  if (!viewerState.matches.length) {
    recentMatches.innerHTML = `<div class="empty-state">No fixtures available yet.</div>`;
  } else {
    recentMatches.innerHTML = viewerState.matches
      .slice(-4)
      .reverse()
      .map(
        (match) => `
          <div class="list-item">
            <div>
              <strong>${viewerEscapeHtml(match.team1)} vs ${viewerEscapeHtml(match.team2)}</strong>
              <div class="list-item-meta">${viewerFormatDate(match.match_date)}</div>
            </div>
            <span class="list-item-meta">Match #${viewerEscapeHtml(match.id)}</span>
          </div>
        `
      )
      .join("");
  }

  const highlight = viewerState.scorers[0];
  document.getElementById("viewerHighlightText").textContent = highlight
    ? `${highlight.name} leads the charts for ${highlight.team} with ${highlight.total_goals} goals.`
    : "Add goals from the admin dashboard to populate player highlights.";
}

function renderViewerTables() {
  const tournamentMap = new Map(viewerState.tournaments.map((item) => [String(item.id), item.name]));

  viewerRenderTable(
    "viewerTournamentTableWrap",
    [
      { label: "ID", key: "id" },
      { label: "Tournament", key: "name" },
      { label: "Start", render: (row) => viewerEscapeHtml(viewerFormatDate(row.start_date)) },
      { label: "End", render: (row) => viewerEscapeHtml(viewerFormatDate(row.end_date)) }
    ],
    viewerState.tournaments,
    "Tournament information will appear here."
  );

  viewerRenderTable(
    "viewerTeamTableWrap",
    [
      { label: "ID", key: "id" },
      { label: "Team", key: "name" },
      { label: "Tournament", render: (row) => viewerEscapeHtml(tournamentMap.get(String(row.tournament_id)) || `#${row.tournament_id}`) }
    ],
    viewerState.teams,
    "Team information will appear here."
  );

  viewerRenderTable(
    "viewerMatchTableWrap",
    [
      { label: "ID", key: "id" },
      { label: "Home", key: "team1" },
      { label: "Away", key: "team2" },
      { label: "Date", render: (row) => viewerEscapeHtml(viewerFormatDate(row.match_date)) }
    ],
    viewerState.matches,
    "Fixtures will appear here once matches are created."
  );

  viewerRenderTable(
    "viewerGoalTableWrap",
    [
      { label: "Match", key: "match_name" },
      { label: "Scorer", key: "scorer" },
      { label: "Assist", render: (row) => viewerEscapeHtml(row.assist || "-") },
      { label: "Minute", key: "minute" }
    ],
    viewerState.goals,
    "Goal updates will appear here."
  );

  viewerRenderTable(
    "viewerScorersTableWrap",
    [
      { label: "Player", key: "name" },
      { label: "Team", key: "team" },
      { label: "Goals", key: "total_goals" }
    ],
    viewerState.scorers,
    "Top scorers will appear here."
  );

  viewerRenderTable(
    "viewerAssistsTableWrap",
    [
      { label: "Player", key: "name" },
      { label: "Team", key: "team" },
      { label: "Assists", key: "total_assists" }
    ],
    viewerState.assists,
    "Top assists will appear here."
  );

  viewerRenderTable(
    "viewerPointsTableWrap",
    [
      { label: "Team", key: "name" },
      { label: "Played", key: "played" },
      { label: "W", key: "wins" },
      { label: "D", key: "draws" },
      { label: "L", key: "losses" },
      { label: "Pts", key: "points" }
    ],
    viewerState.points,
    "Standings will appear here."
  );
}

async function refreshViewerData(message) {
  try {
    const [tournaments, teams, matches, goals, scorers, assists, points] = await Promise.all([
      viewerFetchJSON("/tournaments"),
      viewerFetchJSON("/teams"),
      viewerFetchJSON("/matches/all"),
      viewerFetchJSON("/goals"),
      viewerFetchJSON("/stats/topscorers"),
      viewerFetchJSON("/stats/topassists"),
      viewerFetchJSON("/stats/pointstable")
    ]);

    viewerState.tournaments = tournaments;
    viewerState.teams = teams;
    viewerState.matches = matches;
    viewerState.goals = goals;
    viewerState.scorers = scorers;
    viewerState.assists = assists;
    viewerState.points = points;

    renderViewerOverview();
    renderViewerTables();

    if (message) showViewerToast(message);
  } catch (error) {
    showViewerToast(error.message || "Unable to load viewer data.", true);
  }
}

function bindViewerNavigation() {
  document.querySelectorAll(".nav-button").forEach((button) => {
    button.addEventListener("click", () => showSection(button.dataset.section));
  });

  document.querySelectorAll("[data-jump]").forEach((button) => {
    button.addEventListener("click", () => showSection(button.dataset.jump));
  });
}

function bindViewerActions() {
  document.getElementById("refreshViewerOverview").addEventListener("click", () => refreshViewerData("Overview refreshed."));
  document.getElementById("reloadViewerTournaments").addEventListener("click", () => refreshViewerData("Tournaments reloaded."));
  document.getElementById("reloadViewerTeams").addEventListener("click", () => refreshViewerData("Teams reloaded."));
  document.getElementById("reloadViewerMatches").addEventListener("click", () => refreshViewerData("Matches reloaded."));
  document.getElementById("reloadViewerGoals").addEventListener("click", () => refreshViewerData("Goals reloaded."));
  document.getElementById("reloadViewerStats").addEventListener("click", () => refreshViewerData("Statistics refreshed."));
  document.getElementById("logoutButton").addEventListener("click", logout);
}

window.addEventListener("DOMContentLoaded", async () => {
  bindViewerNavigation();
  bindViewerActions();
  showSection("overview");
  await refreshViewerData();
});
