// storage.js — Tab Stash Data Layer

const Storage = (() => {

  // ── Read all groups ──────────────────────────────────────────────────────
  function getAllGroups() {
    return new Promise((resolve) => {
      chrome.storage.local.get({ groups: [] }, (data) => {
        resolve(data.groups);
      });
    });
  }

  // ── Write all groups ─────────────────────────────────────────────────────
  function saveAllGroups(groups) {
    return new Promise((resolve) => {
      chrome.storage.local.set({ groups }, resolve);
    });
  }

  // ── Create a new group ───────────────────────────────────────────────────
  async function createGroup(name) {
    const groups = await getAllGroups();
    const newGroup = {
      id: Date.now(),
      name: name.trim() || "Untitled Group",
      createdAt: new Date().toISOString(),
      tabs: []
    };
    groups.push(newGroup);
    await saveAllGroups(groups);
    return newGroup;
  }

  // ── Rename a group ───────────────────────────────────────────────────────
  async function renameGroup(groupId, newName) {
    const groups = await getAllGroups();
    const group = groups.find((g) => g.id === groupId);
    if (group) {
      group.name = newName.trim() || group.name;
      await saveAllGroups(groups);
    }
  }

  // ── Delete a group ───────────────────────────────────────────────────────
  async function deleteGroup(groupId) {
    let groups = await getAllGroups();
    groups = groups.filter((g) => g.id !== groupId);
    await saveAllGroups(groups);
  }

  // ── Add tabs to a group ──────────────────────────────────────────────────
  async function addTabsToGroup(groupId, chromeTabs) {
    const groups = await getAllGroups();
    const group = groups.find((g) => g.id === groupId);
    if (!group) return;

    const newTabs = chromeTabs.map((t) => ({
      id: Date.now() + Math.random(),
      title: t.title || "Untitled",
      url: t.url,
      favicon: t.favIconUrl || "",
      savedAt: new Date().toISOString()
    }));

    group.tabs.push(...newTabs);
    await saveAllGroups(groups);
    return newTabs;
  }

  // ── Remove a single tab from a group ────────────────────────────────────
  async function removeTabFromGroup(groupId, tabId) {
    const groups = await getAllGroups();
    const group = groups.find((g) => g.id === groupId);
    if (!group) return;

    group.tabs = group.tabs.filter((t) => t.id !== tabId);
    await saveAllGroups(groups);
  }

  // ── Export all groups as JSON string ────────────────────────────────────
  async function exportData() {
    const groups = await getAllGroups();
    return JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), groups }, null, 2);
  }

  // ── Import groups from JSON string ──────────────────────────────────────
  async function importData(jsonString) {
    const data = JSON.parse(jsonString);
    if (!data.groups || !Array.isArray(data.groups)) throw new Error("Invalid data format");
    await saveAllGroups(data.groups);
  }

  return {
    getAllGroups,
    saveAllGroups,
    createGroup,
    renameGroup,
    deleteGroup,
    addTabsToGroup,
    removeTabFromGroup,
    exportData,
    importData
  };
})();
