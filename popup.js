// popup.js — Tab Stash UI Controller

let allGroups = [];
let currentTabs = [];

// ── Bootstrap ──────────────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", async () => {
  await loadCurrentTabs();
  await renderGroups();
  bindEvents();
});

// ── Fetch open tabs from background ───────────────────────────────────────
function loadCurrentTabs() {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ action: "getCurrentTabs" }, (res) => {
      currentTabs = (res?.tabs || []).filter(
        (t) => t.url && !t.url.startsWith("chrome://") && !t.url.startsWith("chrome-extension://")
      );
      renderOpenTabs();
      resolve();
    });
  });
}

// ── Render the "Open Tabs" list ────────────────────────────────────────────
function renderOpenTabs() {
  const list = document.getElementById("open-tabs-list");
  const counter = document.getElementById("open-tab-count");
  counter.textContent = currentTabs.length;
  list.innerHTML = "";

  if (currentTabs.length === 0) {
    list.innerHTML = `<p class="empty-msg">No stashable tabs open.</p>`;
    return;
  }

  currentTabs.forEach((tab) => {
    const item = document.createElement("div");
    item.className = "tab-item";
    item.innerHTML = `
      <img class="favicon" src="${tab.favIconUrl || 'icons/icon16.png'}" onerror="this.src='icons/icon16.png'" />
      <span class="tab-title" title="${escapeHtml(tab.url)}">${escapeHtml(truncate(tab.title, 45))}</span>
      <button class="btn-icon goto-btn" data-tabid="${tab.id}" data-windowid="${tab.windowId}" title="Switch to tab">↗</button>
    `;
    list.appendChild(item);
  });
}

// ── Render saved groups ────────────────────────────────────────────────────
async function renderGroups() {
  allGroups = await Storage.getAllGroups();
  const container = document.getElementById("groups-container");
  container.innerHTML = "";

  if (allGroups.length === 0) {
    container.innerHTML = `<p class="empty-msg">No saved groups yet. Stash some tabs!</p>`;
    return;
  }

  allGroups.forEach((group) => {
    const card = buildGroupCard(group);
    container.appendChild(card);
  });
}

// ── Build a group card element ─────────────────────────────────────────────
function buildGroupCard(group) {
  const card = document.createElement("div");
  card.className = "group-card";
  card.dataset.groupId = group.id;

  card.innerHTML = `
    <div class="group-header">
      <span class="group-name" data-groupid="${group.id}">${escapeHtml(group.name)}</span>
      <div class="group-actions">
        <span class="tab-badge">${group.tabs.length} tab${group.tabs.length !== 1 ? "s" : ""}</span>
        <button class="btn-icon restore-all-btn" data-groupid="${group.id}" title="Restore all tabs">⟳</button>
        <button class="btn-icon delete-group-btn" data-groupid="${group.id}" title="Delete group">✕</button>
      </div>
    </div>
    <div class="group-tabs" id="tabs-${group.id}">
      ${group.tabs.length === 0
        ? `<p class="empty-msg">Empty group.</p>`
        : group.tabs.map((t) => buildTabRow(group.id, t)).join("")
      }
    </div>
    <div class="group-footer">
      <button class="btn-secondary add-current-btn" data-groupid="${group.id}">+ Add open tabs</button>
    </div>
  `;
  return card;
}

// ── Build a single saved-tab row ───────────────────────────────────────────
function buildTabRow(groupId, tab) {
  return `
    <div class="tab-item saved-tab" data-tabid="${tab.id}" data-groupid="${groupId}">
      <img class="favicon" src="${tab.favicon || 'icons/icon16.png'}" onerror="this.src='icons/icon16.png'" />
      <span class="tab-title" title="${escapeHtml(tab.url)}">${escapeHtml(truncate(tab.title, 40))}</span>
      <button class="btn-icon open-saved-btn" data-url="${escapeHtml(tab.url)}" title="Open tab">↗</button>
      <button class="btn-icon remove-tab-btn" data-tabid="${tab.id}" data-groupid="${groupId}" title="Remove">✕</button>
    </div>
  `;
}

// ── Bind all events ────────────────────────────────────────────────────────
function bindEvents() {

  // Create new group
  document.getElementById("create-group-btn").addEventListener("click", async () => {
    const input = document.getElementById("new-group-name");
    const name = input.value.trim() || "New Group";
    await Storage.createGroup(name);
    input.value = "";
    await renderGroups();
  });

  // Enter key creates group too
  document.getElementById("new-group-name").addEventListener("keydown", async (e) => {
    if (e.key === "Enter") document.getElementById("create-group-btn").click();
  });

  // Stash ALL open tabs into a new group
  document.getElementById("stash-all-btn").addEventListener("click", async () => {
    if (currentTabs.length === 0) return;
    const group = await Storage.createGroup(`Stash — ${formatDate(new Date())}`);
    await Storage.addTabsToGroup(group.id, currentTabs);
    // Close the stashed tabs
    currentTabs.forEach((t) => chrome.runtime.sendMessage({ action: "closeTab", tabId: t.id }));
    await loadCurrentTabs();
    await renderGroups();
  });

  // Export
  document.getElementById("export-btn").addEventListener("click", async () => {
    const json = await Storage.exportData();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tab-stash-export-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  // Import
  document.getElementById("import-btn").addEventListener("click", () => {
    document.getElementById("import-file").click();
  });
  document.getElementById("import-file").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const text = await file.text();
    await Storage.importData(text);
    await renderGroups();
    e.target.value = "";
  });

  // Delegated events on groups container
  const container = document.getElementById("groups-container");

  container.addEventListener("click", async (e) => {
    const btn = e.target.closest("button, .group-name");
    if (!btn) return;

    // Delete group
    if (btn.classList.contains("delete-group-btn")) {
      const gid = Number(btn.dataset.groupid);
      if (confirm("Delete this group and all its saved tabs?")) {
        await Storage.deleteGroup(gid);
        await renderGroups();
      }
    }

    // Restore all tabs
    if (btn.classList.contains("restore-all-btn")) {
      const gid = Number(btn.dataset.groupid);
      const group = allGroups.find((g) => g.id === gid);
      if (!group) return;
      group.tabs.forEach((t) => chrome.runtime.sendMessage({ action: "openTab", url: t.url }));
      await Storage.deleteGroup(gid);
      await renderGroups();
    }

    // Add open tabs to group
    if (btn.classList.contains("add-current-btn")) {
      const gid = Number(btn.dataset.groupid);
      if (currentTabs.length === 0) { alert("No open tabs to add."); return; }
      await Storage.addTabsToGroup(gid, currentTabs);
      currentTabs.forEach((t) => chrome.runtime.sendMessage({ action: "closeTab", tabId: t.id }));
      await loadCurrentTabs();
      await renderGroups();
    }

    // Open a saved tab
    if (btn.classList.contains("open-saved-btn")) {
      chrome.runtime.sendMessage({ action: "openTab", url: btn.dataset.url });
    }

    // Remove a saved tab from group
    if (btn.classList.contains("remove-tab-btn")) {
      const gid = Number(btn.dataset.groupid);
      const tid = Number(btn.dataset.tabid);
      await Storage.removeTabFromGroup(gid, tid);
      await renderGroups();
    }

    // Rename group on name click
    if (btn.classList.contains("group-name")) {
      const gid = Number(btn.dataset.groupid);
      const group = allGroups.find((g) => g.id === gid);
      const newName = prompt("Rename group:", group?.name || "");
      if (newName !== null && newName.trim()) {
        await Storage.renameGroup(gid, newName.trim());
        await renderGroups();
      }
    }
  });

  // Open tab → switch to it
  document.getElementById("open-tabs-list").addEventListener("click", (e) => {
    const btn = e.target.closest(".goto-btn");
    if (!btn) return;
    chrome.runtime.sendMessage({
      action: "focusTab",
      tabId: Number(btn.dataset.tabid),
      windowId: Number(btn.dataset.windowid)
    });
  });
}

// ── Utility helpers ────────────────────────────────────────────────────────
function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function truncate(str, max) {
  return str?.length > max ? str.slice(0, max) + "…" : str || "";
}

function formatDate(date) {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}
