// background.js — Tab Stash Service Worker

// Called when the extension is installed
chrome.runtime.onInstalled.addListener(() => {
  console.log("Tab Stash installed.");

  // Create a right-click context menu on all pages
  chrome.contextMenus?.create({
    id: "stash-current-tab",
    title: "Stash this tab",
    contexts: ["page"]
  });
});

// Listen for messages from popup.js
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "getCurrentTabs") {
    chrome.tabs.query({ currentWindow: true }, (tabs) => {
      sendResponse({ tabs });
    });
    return true; // Keep the message channel open for async response
  }

  if (message.action === "closeTab") {
    chrome.tabs.remove(message.tabId, () => {
      sendResponse({ success: true });
    });
    return true;
  }

  if (message.action === "openTab") {
    chrome.tabs.create({ url: message.url, active: false }, (tab) => {
      sendResponse({ tab });
    });
    return true;
  }

  if (message.action === "focusTab") {
    chrome.tabs.update(message.tabId, { active: true });
    chrome.windows.update(message.windowId, { focused: true });
    sendResponse({ success: true });
    return true;
  }
});

// Optional: Right-click "Stash this tab" handler
chrome.contextMenus?.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "stash-current-tab" && tab) {
    stashSingleTab(tab);
  }
});

// Helper: stash a single tab into "Quick Stash" group
function stashSingleTab(tab) {
  chrome.storage.local.get({ groups: [] }, (data) => {
    const groups = data.groups;
    let quickGroup = groups.find((g) => g.name === "Quick Stash");

    const tabEntry = {
      id: Date.now(),
      title: tab.title || "Untitled",
      url: tab.url,
      favicon: tab.favIconUrl || "",
      savedAt: new Date().toISOString()
    };

    if (quickGroup) {
      quickGroup.tabs.push(tabEntry);
    } else {
      groups.push({
        id: Date.now(),
        name: "Quick Stash",
        createdAt: new Date().toISOString(),
        tabs: [tabEntry]
      });
    }

    chrome.storage.local.set({ groups }, () => {
      chrome.tabs.remove(tab.id);
    });
  });
}
