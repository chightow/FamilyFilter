// options/options.js

document.addEventListener('DOMContentLoaded', async () => {
    const setupSection = document.getElementById('setup-password-section');
    const mainSection = document.getElementById('main-section');
    const blocklistContainer = document.getElementById('blocklist-items');
    const whitelistContainer = document.getElementById('whitelist-items');
    
    const passwordModal = document.getElementById('password-modal');
    const verifyPasswordInput = document.getElementById('verify-password');
    const confirmPasswordBtn = document.getElementById('confirm-password-btn');
    const cancelPasswordBtn = document.getElementById('cancel-password-btn');
    const passwordError = document.getElementById('password-error');

    let pendingDelete = null; // { type: 'block' | 'white', domain: string }
    const AUTH_TIMEOUT_MS = 5 * 60 * 1000; // 5 minutes

    // Initialize UI
    const refreshUI = async () => {
        const { password, blocklist = [], whitelist = [], mode = 'blacklist' } = await chrome.storage.local.get(['password', 'blocklist', 'whitelist', 'mode']);
        
        if (!password) {
            setupSection.classList.remove('hidden');
        } else {
            setupSection.classList.add('hidden');
        }

        renderList(blocklist, blocklistContainer, 'block');
        renderList(whitelist, whitelistContainer, 'white');
        // set mode radio
        const modeBlacklist = document.getElementById('mode-blacklist');
        const modeWhitelist = document.getElementById('mode-whitelist');
        if (modeBlacklist && modeWhitelist) {
            if (mode === 'whitelist') {
                modeWhitelist.checked = true;
            } else {
                modeBlacklist.checked = true;
            }
        }
    };

    const renderList = (list, container, type) => {
        container.innerHTML = '';
        if (list.length === 0) {
            container.innerHTML = '<p style="color: #999; font-style: italic;">No sites added yet.</p>';
            return;
        }
        list.forEach(domain => {
            const div = document.createElement('div');
            div.className = 'item';
            div.innerHTML = `
                <span>${domain}</span>
                <button class="remove-btn" data-domain="${domain}" data-type="${type}">Remove</button>
            `;
            container.appendChild(div);
        });

        // Add event listeners to remove buttons
        container.querySelectorAll('.remove-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                pendingDelete = { type: e.target.dataset.type, domain: e.target.dataset.domain };
                showPasswordModal();
            });
        });
    };

    // Password Setup
    document.getElementById('set-password-btn').addEventListener('click', async () => {
        const newPass = document.getElementById('new-password').value;
        if (newPass.length < 4) {
            alert('Password must be at least 4 characters long.');
            return;
        }
        await chrome.storage.local.set({ password: newPass });
        refreshUI();
    });

    // Add functionality
    document.getElementById('add-block-btn').addEventListener('click', async () => {
        const input = document.getElementById('add-block-input');
        const domain = input.value.trim().toLowerCase();
        if (domain) {
            const { blocklist = [] } = await chrome.storage.local.get('blocklist');
            if (!blocklist.includes(domain)) {
                blocklist.push(domain);
                await chrome.storage.local.set({ blocklist });
                input.value = '';
                refreshUI();
            }
        }
    });

    document.getElementById('add-white-btn').addEventListener('click', async () => {
        const input = document.getElementById('add-white-input');
        const domain = input.value.trim().toLowerCase();
        if (domain) {
            const { whitelist = [] } = await chrome.storage.local.get('whitelist');
            if (!whitelist.includes(domain)) {
                whitelist.push(domain);
                await chrome.storage.local.set({ whitelist });
                input.value = '';
                refreshUI();
            }
        }
    });

    // Mode toggle handling
    const modeBlacklistEl = document.getElementById('mode-blacklist');
    const modeWhitelistEl = document.getElementById('mode-whitelist');
    const changeMode = async (newMode) => {
        await chrome.storage.local.set({ mode: newMode });
        // refresh UI so any mode-specific hints update
        refreshUI();
    };
    if (modeBlacklistEl && modeWhitelistEl) {
        modeBlacklistEl.addEventListener('change', () => { if (modeBlacklistEl.checked) changeMode('blacklist'); });
        modeWhitelistEl.addEventListener('change', () => { if (modeWhitelistEl.checked) changeMode('whitelist'); });
    }

    // Password Modal Logic
    const isAuthenticated = () => {
        try {
            const until = parseInt(sessionStorage.getItem('familyfilter.authUntil') || '0', 10);
            return Date.now() < until;
        } catch (e) {
            return false;
        }
    };

    const markAuthenticated = () => {
        sessionStorage.setItem('familyfilter.authUntil', String(Date.now() + AUTH_TIMEOUT_MS));
    };

    const performPendingDelete = async () => {
        if (!pendingDelete) return;
        const key = pendingDelete.type === 'block' ? 'blocklist' : 'whitelist';
        const { [key]: list = [] } = await chrome.storage.local.get(key);
        const newList = list.filter(d => d !== pendingDelete.domain);
        await chrome.storage.local.set({ [key]: newList });
        pendingDelete = null;
        refreshUI();
    };

    const showPasswordModal = () => {
        if (isAuthenticated()) {
            // Already authenticated this session — perform delete immediately.
            performPendingDelete();
            return;
        }
        passwordModal.style.display = 'flex';
        verifyPasswordInput.value = '';
        passwordError.textContent = '';
        verifyPasswordInput.focus();
    };

    const hidePasswordModal = () => {
        passwordModal.style.display = 'none';
        pendingDelete = null;
    };

    cancelPasswordBtn.addEventListener('click', hidePasswordModal);

    confirmPasswordBtn.addEventListener('click', async () => {
        const entered = verifyPasswordInput.value;
        const { password } = await chrome.storage.local.get('password');
        
        if (entered === password) {
            // Mark session as authenticated briefly so subsequent removals don't re-prompt immediately
            markAuthenticated();
            await performPendingDelete();
            hidePasswordModal();
        } else {
            passwordError.textContent = 'Incorrect password.';
        }
    });

    // Also support 'Enter' in password field
    verifyPasswordInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') confirmPasswordBtn.click();
    });

    await refreshUI();
});
