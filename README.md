# ⬡ Tab Stash — Browser Extension

A clean, dark-themed Chrome extension to save, organize, and restore browser tabs.

---

## 📁 Project Structure

```
tab-stash-extension/
├── manifest.json      — Extension config (MV3)
├── background.js      — Service worker (context menus, message broker)
├── storage.js         — Chrome storage read/write helpers
├── popup.html         — Extension popup UI
├── popup.js           — Popup UI controller
├── popup.css          — Styles
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

---

## 🚀 How to Install (Developer Mode)

1. Open Chrome and go to `chrome://extensions/`
2. Enable **Developer mode** (toggle top-right)
3. Click **"Load unpacked"**
4. Select the `tab-stash-extension/` folder
5. The extension icon appears in your toolbar

---

## ✨ Features

| Feature | Description |
|---|---|
| **Stash All & Close** | Saves ALL open tabs into a new group and closes them |
| **Create Groups** | Name your groups for context (e.g., "Work", "Research") |
| **Add Open Tabs to Group** | Selectively stash into a chosen group |
| **Restore Group** | Opens all tabs from a group in one click |
| **Rename Groups** | Click the group name to rename it |
| **Remove Individual Tabs** | Remove a tab from a saved group |
| **Export / Import** | Back up your stashes as JSON and restore them later |
| **Right-click Stash** | Right-click any page → "Stash this tab" |

---

## 🔑 Permissions Explained

- `tabs` — Read open tab data (URL, title, favicon)
- `storage` — Save groups persistently using chrome.storage.local
- `windows` — Focus windows when switching to a tab

---

## 🛠 Extending the Project

- Add **tag/search** across all saved tabs in `popup.js`
- Add **drag-and-drop** reordering of groups
- Sync across devices with `chrome.storage.sync` instead of `.local`
- Add a **keyboard shortcut** via `commands` in manifest.json
