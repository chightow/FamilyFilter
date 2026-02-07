// popup/popup.js

document.addEventListener('DOMContentLoaded', async () => {
  const blockBtn = document.getElementById('block-btn');
  const currentDomainEl = document.getElementById('current-domain');
  const statusMsg = document.getElementById('status-msg');
  const optionsLink = document.getElementById('open-options');

  // Get current active tab
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.url) {
    blockBtn.disabled = true;
    currentDomainEl.textContent = "Cannot block this page";
    return;
  }

  const url = new URL(tab.url);
  const domain = url.hostname;

  if (domain === "" || url.protocol.startsWith('chrome')) {
    blockBtn.disabled = true;
    currentDomainEl.textContent = "Cannot block system pages";
    return;
  }

  currentDomainEl.textContent = domain;

  // If extension is in whitelist mode, popup blocking is disabled
  const { mode = 'blacklist' } = await chrome.storage.local.get('mode');
  if (mode === 'whitelist') {
    blockBtn.disabled = true;
    blockBtn.textContent = 'Disabled in Whitelist Mode';
    statusMsg.textContent = 'Blocking from the popup is disabled while Whlist mode is active. Manage allowed sites in Settings.';
    optionsLink.addEventListener('click', (e) => {
      e.preventDefault();
      chrome.runtime.openOptionsPage();
    });
    return;
  }

  // Check if already blocked
  const { blocklist = [] } = await chrome.storage.local.get('blocklist');
  if (blocklist.includes(domain)) {
    blockBtn.disabled = true;
    blockBtn.textContent = "Already Blocked";
  }

  blockBtn.addEventListener('click', async () => {
    const { blocklist = [] } = await chrome.storage.local.get('blocklist');
    if (!blocklist.includes(domain)) {
      blocklist.push(domain);
      await chrome.storage.local.set({ blocklist });
      statusMsg.textContent = "Site blocked successfully!";
      blockBtn.disabled = true;
      blockBtn.textContent = "Blocked";
    }
  });

  optionsLink.addEventListener('click', (e) => {
    e.preventDefault();
    chrome.runtime.openOptionsPage();
  });
});
