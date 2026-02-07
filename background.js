// background.js

chrome.runtime.onInstalled.addListener(async () => {
  const result = await chrome.storage.local.get(['blocklist', 'whitelist', 'password', 'mode']);
  if (!result.blocklist) {
    await chrome.storage.local.set({ blocklist: [] });
  }
  if (!result.whitelist) {
    await chrome.storage.local.set({ whitelist: [] });
  }
  if (!result.password) {
    // For now we'll leave password unset until options page is used.
  }
  const mode = result.mode || 'blacklist';
  await updateModeBehavior(mode);
});

async function updateBlockingRules() {
  const result = await chrome.storage.local.get(['blocklist', 'whitelist']);
  const blocklist = result.blocklist || [];
  const whitelist = result.whitelist || [];

  const existingRules = await chrome.declarativeNetRequest.getDynamicRules();
  const existingIds = existingRules.map(rule => rule.id);

  const newRules = blocklist.map((domain, index) => {
    // Basic domain matching rule
    return {
      id: index + 1,
      priority: 1,
      action: { 
        type: 'redirect',
        redirect: { extensionPath: '/blocked/blocked.html' }
      },
      condition: {
        urlFilter: `||${domain}`,
        resourceTypes: ['main_frame']
      }
    };
  });

  // Whitelist rules (higher priority bypass)
  const whitelistRules = whitelist.map((domain, index) => {
    return {
      id: blocklist.length + index + 1,
      priority: 2, // Higher priority than block
      action: { type: 'allow' },
      condition: {
        urlFilter: `||${domain}`,
        resourceTypes: ['main_frame']
      }
    };
  });

  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: existingIds,
    addRules: [...newRules, ...whitelistRules]
  });
}

// Whitelist-mode tab redirect handling
let tabUpdateHandler = null;
async function enableWhitelistMode() {
  // Remove any dynamic rules to avoid conflicts
  try {
    const existing = await chrome.declarativeNetRequest.getDynamicRules();
    const ids = existing.map(r => r.id);
    if (ids.length) {
      await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds: ids });
    }
  } catch (e) {
    // ignore
  }

  if (tabUpdateHandler) {
    chrome.tabs.onUpdated.removeListener(tabUpdateHandler);
    tabUpdateHandler = null;
  }

  tabUpdateHandler = async (tabId, changeInfo, tab) => {
    if (!changeInfo || changeInfo.status !== 'loading') return;
    if (!tab || !tab.url) return;
    const url = tab.url;
    // Ignore extension pages, chrome internals, and the blocked page itself
    const runtimeUrl = chrome.runtime.getURL('blocked/blocked.html');
    if (url.startsWith('chrome:') || url.startsWith('edge:') || url.startsWith('about:')) return;
    if (url.startsWith(runtimeUrl)) return;
    if (url.startsWith('chrome-extension://')) return;
    if (!url.startsWith('http://') && !url.startsWith('https://')) return;

    let hostname = '';
    try {
      hostname = new URL(url).hostname;
    } catch (e) {
      return;
    }

    const { whitelist = [] } = await chrome.storage.local.get('whitelist');
    const allowed = whitelist.some(d => d && hostname.endsWith(d));
    if (!allowed) {
      // redirect to blocked page
      try {
        await chrome.tabs.update(tabId, { url: runtimeUrl });
      } catch (e) {
        // ignore navigation errors
      }
    }
  };

  chrome.tabs.onUpdated.addListener(tabUpdateHandler);
}

async function disableWhitelistMode() {
  if (tabUpdateHandler) {
    try { chrome.tabs.onUpdated.removeListener(tabUpdateHandler); } catch (e) {}
    tabUpdateHandler = null;
  }
  // Rebuild dynamic rules for blacklist behavior
  await updateBlockingRules();
}

async function updateModeBehavior(mode) {
  if (mode === 'whitelist') {
    await enableWhitelistMode();
  } else {
    await disableWhitelistMode();
  }
}

// Listen for storage changes to update rules automatically
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  if (changes.mode) {
    const newMode = changes.mode.newValue || 'blacklist';
    updateModeBehavior(newMode);
    return;
  }
  if (changes.blocklist || changes.whitelist) {
    // Only update DNR rules when in blacklist mode
    chrome.storage.local.get('mode', (res) => {
      const mode = res.mode || 'blacklist';
      if (mode === 'blacklist') updateBlockingRules();
    });
  }
});
