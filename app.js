/* Evony Prestige Tracker — application logic.
   State lives in localStorage under "evonyLog" (the kill ledger) and
   "goal" (the prestige target). Monster and general data come from
   monsters.js and generals.js, which are loaded first. */

const STORAGE_KEY_LOG = "evonyLog";
const STORAGE_KEY_GOAL = "goal";

let log = loadLog();
let goal = Number(localStorage.getItem(STORAGE_KEY_GOAL)) || 0;

let selectedMonster = null;
let suggestions = [];
let activeSuggestion = -1;
let currentSort = "none";

const searchBox = document.getElementById("monsterSearch");
const autocompleteList = document.getElementById("autocompleteList");
const leadGeneral = document.getElementById("leadGeneral");
const assistantGeneral = document.getElementById("assistantGeneral");
const staminaReduction = document.getElementById("staminaReduction");
const displayLead = document.getElementById("displayLead");
const displayAssistant = document.getElementById("displayAssistant");
const baseStamina = document.getElementById("baseStamina");
const finalStamina = document.getElementById("finalStamina");
const goalInput = document.getElementById("prestigeGoal");

goalInput.value = goal;

/* ====================================================================
   STORAGE
   ==================================================================== */

function loadLog() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY_LOG));
    if (!Array.isArray(stored)) return [];

    // Discard anything that does not match the expected entry shape so a
    // corrupted save cannot break the ledger on load.
    return stored
      .filter((entry) => entry && typeof entry === "object")
      .map((entry) => ({
        name: typeof entry.name === "string" ? entry.name : "",
        kills: Number.isFinite(Number(entry.kills))
          ? Math.max(0, Math.floor(Number(entry.kills)))
          : 0,
      }));
  } catch (error) {
    return [];
  }
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY_LOG, JSON.stringify(log));
  } catch (error) {
    // Storage can be unavailable in private browsing modes. The session
    // still works, it just will not persist.
  }
}

function findMonster(name) {
  return monsters.find((m) => m.name === name);
}

/* ====================================================================
   GENERAL SYSTEM
   ==================================================================== */

function getGeneral(id) {
  return generals.find((g) => g.id === id);
}

function populateGeneralMenus() {
  const currentLead = leadGeneral.value;
  const currentAssist = assistantGeneral.value;

  leadGeneral.innerHTML = '<option value="none">None</option>';
  assistantGeneral.innerHTML = '<option value="none">None</option>';

  generals.forEach((g) => {
    // A general cannot hold both slots at once, so each menu omits
    // whoever is already assigned to the other slot.
    if (g.roles.includes("lead") && g.id !== currentAssist) {
      const option = document.createElement("option");
      option.value = g.id;
      option.textContent = g.name;
      leadGeneral.appendChild(option);
    }

    if (g.roles.includes("assistant") && g.id !== currentLead) {
      const option = document.createElement("option");
      option.value = g.id;
      option.textContent = g.name;
      assistantGeneral.appendChild(option);
    }
  });

  if ([...leadGeneral.options].some((o) => o.value === currentLead)) {
    leadGeneral.value = currentLead;
  }

  if ([...assistantGeneral.options].some((o) => o.value === currentAssist)) {
    assistantGeneral.value = currentAssist;
  }
}

/* Returns the combined stamina reduction as a percentage, or -1 when the
   chosen pairing is not valid in game. */
function calculateReduction() {
  const lead = getGeneral(leadGeneral.value);
  const assist = getGeneral(assistantGeneral.value);

  if (!lead && !assist) return 0;

  // The same general cannot lead and assist the same march.
  if (lead && assist && lead.id === assist.id) return -1;

  // Nathanael Greene and Maria Theresa cannot be paired together.
  if (
    (lead?.id === "greene" && assist?.id === "maria") ||
    (lead?.id === "maria" && assist?.id === "greene")
  ) {
    return -1;
  }

  let total = 0;
  if (lead) total += lead.reduction;
  if (assist) total += assist.reduction;
  return total;
}

/* Stamina cost of a single kill after the current march reduction. */
function effectiveStamina(monster, reduction = calculateReduction()) {
  if (!monster) return 0;
  if (reduction <= 0) return monster.stamina;
  return Math.ceil(monster.stamina * (1 - reduction / 100));
}

function updateReduction() {
  const reduction = calculateReduction();
  const lead = getGeneral(leadGeneral.value);
  const assist = getGeneral(assistantGeneral.value);

  displayLead.textContent = lead ? lead.name : "None";
  displayAssistant.textContent = assist ? assist.name : "None";
  staminaReduction.textContent = reduction < 0 ? "Invalid pairing" : reduction + "%";

  if (selectedMonster) {
    baseStamina.textContent = selectedMonster.stamina;
    finalStamina.textContent = effectiveStamina(selectedMonster, reduction);
  } else {
    baseStamina.textContent = "0";
    finalStamina.textContent = "0";
  }
}

/* ====================================================================
   MONSTER SEARCH
   ==================================================================== */

function getSuggestions() {
  const text = searchBox.value.trim().toLowerCase();
  if (!text) return [];

  return monsters.filter((m) => m.name.toLowerCase().includes(text)).slice(0, 15);
}

function renderSuggestions() {
  autocompleteList.innerHTML = "";
  suggestions = getSuggestions();
  activeSuggestion = -1;

  suggestions.forEach((monster, index) => {
    const item = document.createElement("div");
    item.className = "autocomplete-item";
    item.id = "suggestion-" + index;
    item.setAttribute("role", "option");
    item.textContent = monster.name;
    item.onclick = () => chooseMonster(index);
    autocompleteList.appendChild(item);
  });

  searchBox.setAttribute("aria-expanded", suggestions.length > 0 ? "true" : "false");
}

/* Moves the keyboard highlight and keeps the active item in view. */
function highlightSuggestion() {
  const items = [...autocompleteList.children];

  items.forEach((item, index) => {
    item.classList.toggle("active", index === activeSuggestion);
  });

  const current = activeSuggestion >= 0 ? items[activeSuggestion] : null;

  if (!current) {
    searchBox.removeAttribute("aria-activedescendant");
    return;
  }

  searchBox.setAttribute("aria-activedescendant", current.id);

  if (typeof current.scrollIntoView === "function") {
    current.scrollIntoView({ block: "nearest" });
  }
}

function closeSuggestions() {
  autocompleteList.innerHTML = "";
  suggestions = [];
  activeSuggestion = -1;
  searchBox.setAttribute("aria-expanded", "false");
  searchBox.removeAttribute("aria-activedescendant");
}

function chooseMonster(index) {
  if (!suggestions[index]) return;

  selectedMonster = suggestions[index];
  searchBox.value = selectedMonster.name;
  closeSuggestions();
  updateReduction();
}

searchBox.addEventListener("input", () => {
  selectedMonster = null;
  renderSuggestions();
  updateReduction();
});

searchBox.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeSuggestions();
    return;
  }

  if (!suggestions.length) return;

  if (e.key === "ArrowDown") {
    e.preventDefault();
    activeSuggestion = (activeSuggestion + 1) % suggestions.length;
    highlightSuggestion();
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    activeSuggestion = (activeSuggestion - 1 + suggestions.length) % suggestions.length;
    highlightSuggestion();
  } else if ((e.key === "Enter" || e.key === "Tab") && activeSuggestion >= 0) {
    e.preventDefault();
    chooseMonster(activeSuggestion);
  }
});

// Dismiss any open suggestion list when the user clicks elsewhere.
document.addEventListener("click", (e) => {
  if (!e.target.closest(".autocomplete")) {
    closeSuggestions();
  }

  if (!e.target.closest(".kill-monster-cell")) {
    document.querySelectorAll(".autocomplete-list-table").forEach((list) => {
      list.innerHTML = "";
    });
  }
});

/* ====================================================================
   LEDGER MANAGEMENT
   ==================================================================== */

function addKills(amount) {
  if (!selectedMonster) {
    alert("Select a monster first.");
    searchBox.focus();
    return;
  }

  let entry = log.find((x) => x.name === selectedMonster.name);

  if (!entry) {
    entry = { name: selectedMonster.name, kills: 0 };
    log.push(entry);
  }

  entry.kills += amount;
  save();
  update();
}

function addEmptyRow() {
  log.push({ name: "", kills: 0 });
  save();
  update();
}

function deleteRow(index) {
  log.splice(index, 1);
  save();
  update();
}

function clearLog() {
  if (!log.length) return;

  if (confirm("Delete all tracked monsters? This cannot be undone.")) {
    log = [];
    save();
    update();
  }
}

function updateMonsterName(index, value) {
  const monster = findMonster(value);
  log[index].name = monster ? monster.name : "";
  save();
  update();
}

function updateKillAmount(index, value) {
  let amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) amount = 0;

  log[index].kills = Math.floor(amount);
  save();
  update();
}

/* Attaches a per-row monster picker to a ledger name input. */
function createTableAutocomplete(input, index) {
  const list = document.createElement("div");
  list.className = "autocomplete-list-table";
  input.parentNode.appendChild(list);

  input.addEventListener("input", () => {
    list.innerHTML = "";
    const text = input.value.trim().toLowerCase();
    if (!text) return;

    const matches = monsters.filter((m) => m.name.toLowerCase().includes(text)).slice(0, 10);

    matches.forEach((m) => {
      const item = document.createElement("div");
      item.className = "autocomplete-item";
      item.textContent = m.name;
      item.onclick = () => {
        input.value = m.name;
        list.innerHTML = "";
        updateMonsterName(index, m.name);
      };
      list.appendChild(item);
    });
  });

  // Commit whatever was typed when the field is left, so a name entered
  // without using the picker is still recognised.
  input.addEventListener("change", () => {
    updateMonsterName(index, input.value.trim());
  });
}

/* ====================================================================
   LEDGER TABLE
   ==================================================================== */

function sortLedger(displayLog, reduction) {
  return displayLog.sort((a, b) => {
    const entryA = a.entry;
    const entryB = b.entry;
    const monsterA = findMonster(entryA.name);
    const monsterB = findMonster(entryB.name);

    // Unrecognised rows always sink to the bottom.
    if (!monsterA && !monsterB) return 0;
    if (!monsterA) return 1;
    if (!monsterB) return -1;

    if (currentSort === "name") {
      return entryA.name.localeCompare(entryB.name);
    }

    if (currentSort === "kills") {
      return entryB.kills - entryA.kills;
    }

    if (currentSort === "prestige") {
      return monsterB.prestige * entryB.kills - monsterA.prestige * entryA.kills;
    }

    if (currentSort === "stamina") {
      return (
        effectiveStamina(monsterB, reduction) * entryB.kills -
        effectiveStamina(monsterA, reduction) * entryA.kills
      );
    }

    if (currentSort === "efficiency") {
      return monsterB.prestige / monsterB.stamina - monsterA.prestige / monsterA.stamina;
    }

    return 0;
  });
}

function buildTable() {
  const table = document.getElementById("logTable");
  const reduction = calculateReduction();
  table.innerHTML = "";

  // Keep the original index alongside each entry so sorting the view does
  // not break edits and deletes, which act on the underlying ledger.
  let displayLog = log.map((entry, originalIndex) => ({ entry, originalIndex }));

  if (currentSort !== "none") {
    displayLog = sortLedger(displayLog, reduction);
  }

  displayLog.forEach((item) => {
    const entry = item.entry;
    const index = item.originalIndex;
    const monster = findMonster(entry.name);

    const row = document.createElement("tr");
    if (!monster && entry.name !== "") {
      row.classList.add("invalid-row");
    }

    const monsterCell = document.createElement("td");
    monsterCell.className = "kill-monster-cell";
    const monsterInput = document.createElement("input");
    monsterInput.className = "kill-monster-input";
    monsterInput.value = entry.name;
    monsterInput.placeholder = "Search monster";
    monsterInput.setAttribute("aria-label", "Monster name");
    monsterCell.appendChild(monsterInput);
    createTableAutocomplete(monsterInput, index);

    const killCell = document.createElement("td");
    const killInput = document.createElement("input");
    killInput.type = "number";
    killInput.min = 0;
    killInput.step = 1;
    killInput.className = "kill-number";
    killInput.value = entry.kills;
    killInput.setAttribute("aria-label", "Kill count");
    killInput.onchange = () => updateKillAmount(index, killInput.value);
    killCell.appendChild(killInput);

    const prestige = monster ? monster.prestige * entry.kills : 0;
    const stamina = monster ? effectiveStamina(monster, reduction) * entry.kills : 0;

    const prestigeCell = document.createElement("td");
    prestigeCell.className = "num";
    prestigeCell.textContent = formatNumber(prestige);

    const staminaCell = document.createElement("td");
    staminaCell.className = "num";
    staminaCell.textContent = formatNumber(stamina);

    const deleteCell = document.createElement("td");
    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.textContent = "🗑";
    deleteButton.className = "delete-button";
    deleteButton.setAttribute("aria-label", "Remove row");
    deleteButton.onclick = () => deleteRow(index);
    deleteCell.appendChild(deleteButton);

    row.appendChild(monsterCell);
    row.appendChild(killCell);
    row.appendChild(prestigeCell);
    row.appendChild(staminaCell);
    row.appendChild(deleteCell);
    table.appendChild(row);
  });
}

/* ====================================================================
   TOTALS AND STATISTICS
   ==================================================================== */

function formatNumber(value) {
  return Number(value).toLocaleString("en-US");
}

function setText(id, value) {
  document.getElementById(id).textContent = value;
}

function currentPrestigeValue() {
  return log.reduce((total, entry) => {
    const monster = findMonster(entry.name);
    return monster ? total + monster.prestige * entry.kills : total;
  }, 0);
}

function update() {
  const reduction = calculateReduction();
  const unique = new Set();
  let prestige = 0;
  let stamina = 0;
  let kills = 0;

  log.forEach((entry) => {
    const monster = findMonster(entry.name);
    if (!monster) return;

    unique.add(monster.name);
    kills += entry.kills;
    prestige += monster.prestige * entry.kills;
    stamina += effectiveStamina(monster, reduction) * entry.kills;
  });

  setText("currentPrestige", formatNumber(prestige));
  setText("monsterPrestige", formatNumber(prestige));
  setText("staminaUsed", formatNumber(stamina));
  setText("uniqueMonsters", formatNumber(unique.size));
  setText("totalKills", formatNumber(kills));
  setText("totalPrestige", formatNumber(prestige));
  setText("averagePrestige", kills === 0 ? "0" : formatNumber(Math.floor(prestige / kills)));

  const percent = goal === 0 ? 0 : (prestige / goal) * 100;
  const progressBar = document.getElementById("progressBar");

  // The bar itself stops at 100% so the layout holds, but the label keeps
  // counting past the goal.
  progressBar.style.width = Math.min(percent, 100) + "%";
  progressBar.textContent = percent.toFixed(1) + "%";
  progressBar.parentElement.setAttribute("aria-valuenow", percent.toFixed(1));

  buildTable();
}

/* ====================================================================
   EXPORT AND BACKUP
   ==================================================================== */

function getExportTimestamp() {
  return new Date().toLocaleString("en-US", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
}

/* Ledger rows that match a known monster, with totals already calculated
   using the current march reduction. Shared by every export path so they
   cannot drift apart. */
function getExportRows() {
  const reduction = calculateReduction();

  return log
    .map((entry) => ({ entry, monster: findMonster(entry.name) }))
    .filter((row) => row.monster)
    .map(({ entry, monster }) => ({
      name: monster.name,
      kills: entry.kills,
      prestige: monster.prestige * entry.kills,
      stamina: effectiveStamina(monster, reduction) * entry.kills,
    }));
}

function downloadFile(contents, filename, mimeType) {
  const blob = new Blob([contents], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function exportCSV() {
  const prestige = currentPrestigeValue();
  const percent = goal === 0 ? 0 : (prestige / goal) * 100;
  const reduction = calculateReduction();

  let csv = "Evony Prestige Tracker Export\n";
  csv += `Created Date/Time,${getExportTimestamp()}\n`;
  csv += `Prestige Goal,${goal}\n`;
  csv += `Current Prestige,${prestige}\n`;
  csv += `Goal Completion,${percent.toFixed(2)}%\n`;
  csv += `Stamina Reduction,${reduction < 0 ? "Invalid pairing" : reduction + "%"}\n\n`;
  csv += "Monster,Kills,Prestige,Stamina\n";

  getExportRows().forEach((row) => {
    csv += `${row.name},${row.kills},${row.prestige},${row.stamina}\n`;
  });

  downloadFile(csv, "Evony_Prestige_Tracker.csv", "text/csv;charset=utf-8");
}

function exportJSON() {
  const prestige = currentPrestigeValue();

  const exportData = {
    created: getExportTimestamp(),
    goal: goal,
    currentPrestige: prestige,
    completion: goal === 0 ? 0 : (prestige / goal) * 100,
    staminaReduction: calculateReduction(),
    ledger: log,
  };

  downloadFile(
    JSON.stringify(exportData, null, 2),
    "Evony_Prestige_Tracker_Backup.json",
    "application/json",
  );
}

function copyTable() {
  let text = "Monster\tKills\tPrestige\tStamina\n";

  getExportRows().forEach((row) => {
    text += `${row.name}\t${row.kills}\t${row.prestige}\t${row.stamina}\n`;
  });

  if (!navigator.clipboard) {
    alert("Copying is not available in this browser. Use Backup Save or Export CSV instead.");
    return;
  }

  navigator.clipboard.writeText(text).then(
    () => alert("Table copied to the clipboard."),
    () => alert("Could not copy the table. Use Backup Save or Export CSV instead."),
  );
}

/* ====================================================================
   EVENTS
   ==================================================================== */

leadGeneral.addEventListener("change", () => {
  populateGeneralMenus();
  updateReduction();
  update();
});

assistantGeneral.addEventListener("change", () => {
  populateGeneralMenus();
  updateReduction();
  update();
});

goalInput.addEventListener("change", (e) => {
  goal = Math.max(0, Math.floor(Number(e.target.value) || 0));
  e.target.value = goal;

  try {
    localStorage.setItem(STORAGE_KEY_GOAL, goal);
  } catch (error) {
    // Ignore storage failures; the goal still applies for this session.
  }

  update();
});

function changeSort() {
  currentSort = document.getElementById("sortSelect").value;
  buildTable();
}

/* ====================================================================
   START
   ==================================================================== */

populateGeneralMenus();
updateReduction();
update();
