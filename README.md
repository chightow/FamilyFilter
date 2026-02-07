# FamilyFilter

**Overview:**
- **What it does:** FamilyFilter is a local Chrome extension that lets you maintain a URL blocklist and whitelist. Blocked sites are redirected to a local "Access Denied" page. All settings (blocklist, whitelist, and parent password) are stored locally in the browser using `chrome.storage.local`. No external data collection or servers are used.

**Motivation:**
- FamilyFilter is a simple, open-source web blocker built for parents who want a lightweight, transparent way to help manage their children's web access while the children are under the authority of a school or other institution.
- The goal is to bring parents into the decision process about what content is appropriate for their children during school hours. It is intentionally simple and locally controlled so families retain full ownership of settings and data.
- This is a best-effort tool — it is not foolproof. Determined users can disable or remove a browser extension. The most effective deployments are cooperative: work with your school system to ensure the extension is installed and cannot be removed on managed devices, and collaborate on the whitelist/blacklist entries so students have access to the sites they need to complete their schoolwork.
- FamilyFilter is not a replacement for comprehensive device management or network-level filtering; it's a lightweight, open solution to encourage parent involvement and to make content controls visible and configurable.

**Quick Features:**
- Block the current site from the popup with one click.
- Manage and remove sites from blocklist/whitelist on the Options page (removal requires a parent password).
- Optional "Whitelist Mode" (only sites in the whitelist are allowed; all others are blocked).

**Installation:**
**Installation / Publishing:**
- FamilyFilter is intended to be published to the Chrome Web Store (or other browser add-on stores). Once published, users can install it directly from the store.
- For development and testing only, you may load the extension unpacked via `chrome://extensions/` (Developer mode). This is optional and not required for end users.

**How to Use**

- Popup (quick block):
  - Visit any site in Chrome.
  - Click the FamilyFilter toolbar icon.
  - Click **Block this Site** to add the current domain to the blocklist.
  - Note: When **Whitelist** mode is enabled in the Options, the popup block action is disabled — manage allowed sites from the Options page instead.

- Options page (manage lists and password):
  - Click the FamilyFilter toolbar icon and select **Manage Filter / Set Password**, or open the options page via the Extensions page.
  - **Set Parent Password** (first use): enter a password (min 4 characters). This password is required to remove entries from lists.
  - **Add to Blocklist / Whitelist:** enter a domain (e.g. `example.com`) in the appropriate field and click **Add**.
  - **Remove:** click **Remove** next to an entry; you will be prompted for the parent password. After correct entry, the item is removed.
  - After a successful password entry, subsequent removals in the same Options tab are allowed for 5 minutes (session authentication).

**Whitelist Mode**

- Behavior: In Whitelist Mode, only sites present in the whitelist are permitted. Any site not on the whitelist will be redirected to the blocked page.

- How to enable Whitelist Mode now (developer / quick way):
- Mode toggle (now available in the Options page):
  - Open the FamilyFilter Options page (click the toolbar icon → Manage Filter / Set Password).
  - Under **Mode** choose:
    - **Blacklist (default)** — Sites on the *Blocklist* are blocked; all other sites are allowed.
    - **Whitelist** — Only sites on the *Whitelist* are allowed; all other sites are blocked.
  - The change takes effect immediately.

If you prefer the console method, the `mode` key in `chrome.storage.local` still controls behavior (`'whitelist'` or `'blacklist'`).

- Note: The extension ships with `blocklist` and `whitelist` arrays. When in `whitelist` mode make sure the whitelist contains any sites you want available (including internal sites like `localhost` if needed).

**Data & Privacy**
- All data is stored locally in your browser via `chrome.storage.local` and never transmitted outside your machine.

**Troubleshooting**
- If icons do not load, confirm image files exist in `icons/` (e.g. `icon128.png`).
- If a blocked site still loads, open `chrome://extensions/`, refresh the FamilyFilter extension, then reload the page.
- To reset lists and password from scratch, open the Options page console and run:

```javascript
chrome.storage.local.set({ blocklist: [], whitelist: [], password: null, mode: 'blacklist' }, () => console.log('FamilyFilter reset'));
```

**Development notes / TODO**
- Consider adding a UI toggle on the Options page to switch between `whitelist` and `blacklist` modes (currently can be toggled via the console as shown above).

---

If you want, I can add a UI control to `options/options.html` to toggle Whitelist Mode directly from the Options page. Would you like me to implement that now?