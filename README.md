# WSP User Scripts

> A set of userscript extensions for **WSP**

[![License: Unlicense](https://img.shields.io/badge/License-Unlicense-blue.svg)](http://unlicense.org/)
[![Tampermonkey](https://img.shields.io/badge/Tampermonkey-supported-success.svg)](https://www.tampermonkey.net/)
[![Verified on WSP](https://img.shields.io/badge/Verified_on_WSP-V37.0.0.54i-informational)](https://github.com/pertsevpy/WSP)

The scripts add missing features and improve the UI of WSP — on top of the stock web interface.  
They are installed into the browser via Tampermonkey (or an equivalent) and work without modifying the server itself.

> ⚠️ If you accidentally found this repository — you most likely don't need it.  
> The scripts are written for a specific installation and specific server versions. Functionality is not guaranteed.

---

## Table of Contents

- [Requirements](#requirements)
- [Installation](#installation)
- [Configuring Server Addresses](#configuring-server-addresses)
- [Active Scripts](#active-scripts)
  - [WSP_pageoperator_ui](#wsp_pageoperator_uiuserjs)
  - [WSP_sync_object_names](#wsp_sync_object_namesuserjs)
  - [WSP_user_sync](#wsp_user_syncuserjs)
  - [WSP_engineering_report](#wsp_engineering_reportuserjs)
- [Deprecated Scripts](#deprecated-scripts)
- [Privacy](#privacy)
- [Verified Versions](#verified-versions)
- [License](#license)

---

## Requirements

- Browser: Firefox / Chrome / Edge / Opera (any modern one).
- Extension **[Tampermonkey](https://www.tampermonkey.net/)** or compatible (Violentmonkey, Greasemonkey).


## Installation

1. Install Tampermonkey (or an equivalent).
2. Open the desired `*.user.js` file in this repository and click **Raw** — Tampermonkey will offer to install it.
   
   Alternatively: Tampermonkey dashboard → **Create a new script** → paste the file contents → **Save**.
3. Reload the WSP page.

The scripts use `GM.xmlHttpRequest` (to bypass CORS) and contain `@connect` directives for typical hosts. If your server is reachable at a different address — see the next section.

## Configuring Server Addresses

The scripts contain `@match` directives for typical addresses:

```javascript
// @match        *://127.0.0.1/*
// @match        *://localhost/*
// @match        *://192.168.1.100/*
```

If your server is reachable at a different address/port:
1. Edit the `@match` lines in the script header.
2. Add the corresponding `@connect` directive (for `GM.xmlHttpRequest`).
3. `BASE_URL` inside the scripts is typically taken from `location.origin`, so there is no need to change it — just specify the host correctly in `@match`/`@connect`.

---

## Active Scripts

| Script | Version | Purpose |
|---|---|---|
| [`WSP_pageoperator_ui.user.js`](#wsp_pageoperator_uiuserjs) | 3.5.0 | Operator UI: font, accordion, event feed click, "Close All" (alarms, with cancellation), theme (light/dark/off), connection indicator, tab memory, filter auto-clear |
| [`WSP_sync_object_names.user.js`](#wsp_sync_object_namesuserjs) | 1.3.0 | Synchronization of object names: `nameobj` → `full_name` via `/api/general/`. Works on versions V37.0.0.25 - V37.0.0.54i |
| [`WSP_user_sync.user.js`](#wsp_user_syncuserjs) | 2.2.1 | Synchronization of assigned objects between users |
| [`WSP_engineering_report.user.js`](#wsp_engineering_reportuserjs) | 3.1.0 | Engineering report: list of a user's objects with full name, phones, address, and CSV export |


`WSP_sync_object_names.user.js` works on versions V37.0.0.25 - V37.0.0.54i.  
The other scripts have been verified on V37.0.0.54i.


### `WSP_pageoperator_ui.user.js`

Comprehensive improvement of the WSP operator page:

- **Event feed font** — increased the event feed font size to 16 px.
- **Clickable event feed rows** — clicking a row opens the card of the corresponding object (with number normalization, waiting for the tile to render, and diagnostics in the console).
- **"Alarms" accordion** — the alarms block can be collapsed in the same way as the faults block.
- **"Close All" button** next to "Alarms" — clears alarms for all objects whose tiles are currently in the DOM, via `POST /api/objectClearAlarms/{num}` (sequentially, with a 250 ms delay).
- **Light theme** — lightens the dark-gray backgrounds (headers, tables, panels) to light gray for better readability.
- **Connection loss indicator** — when the server connection is lost, the `.inner` background turns red, the tab title changes to "No connection — WSP", and the `wsp:connection-changed` event is dispatched.
- **Tab memory** in the object card — the last active tab is restored on the next open (`localStorage`).
- **One-time checkbox activation** for "Hide names" and "Hide test messages" — each checkbox is enabled only once; repeated clicks are prevented.
- **"Object Filter" auto-clear** — the field is cleared N seconds after the last click on it.


### `WSP_sync_object_names.user.js`

Synchronization of **object names**: takes `nameobj` from `/api/managerobject/` and writes it to `full_name` of each object via `GET`/`PUT /api/general/{numobj}`.

- **Progress bar**, **change log**, and **"Cancel"** and **"Copy report"** buttons.
- **Object range** is configurable (`NUMOBJ_MIN`–`NUMOBJ_MAX`, default 10–1000).
- Shows a summary upon completion: how many were changed, unchanged, and errored.

### `WSP_user_sync.user.js`

A **"Synchronize users with the first one"** button on the **"Access Manager"** page.

Logic:
1. Takes the reference object list from user `FIRST_USER`.
2. **"Clears"** the state for each user in the `usernames` array — requests the current list and sends it back via `PUT /api/objects/` (the new WSP API toggles state rather than setting it — resending the same list resets it).
3. Synchronizes all users with the reference.
4. Shows the result in an `alert` and details in the console.

> ⚠️ In the public version, `usernames` is **anonymized** (`user1`…`user5`). For a working installation, substitute your own logins locally — **do not commit real logins to a public repository**.

### `WSP_engineering_report.user.js`

A **"Object List"** button on the **"Home"** tab (in the "Administration" block, next to "Synchronize names").

On click:
1. Requests the user list (`/api/users/`) and shows a selector.
2. Collects objects assigned to the selected user (`/api/objectsuser/<login>`), and for each one pulls:
   - Full name and phones — from `/api/owner/<numobj>`;
   - address (town, region, street, building) — from `/api/general/<numobj>`.
3. Shows the table in a modal window with **"Save CSV"** and **"Close"** buttons.

CSV is saved in **UTF-8 with BOM** and a `;` separator — opens correctly in Russian Excel. File name: `objects_<login>_<YYYY-MM-DD-HH-MM-SS>.csv`.


## Deprecated Scripts

Kept for compatibility with servers of **version below 30.\***  

Older versions can be found in [releases](https://github.com/pertsevpy/WSP/releases)

For current versions, use the replacements listed in the table.

| Deprecated script | Replacement |
|---|---|
| `WSP_pageoperator.user.js` | `WSP_pageoperator_ui.user.js` |
| `WSP_menu_main_page.user.js` | `WSP_engineering_report.user.js` |
| `WSP_pagemanageraccess.user.js` | `WSP_user_sync.user.js` |
| `WSP_more_events.user.js` | Not needed — fixed in current WSP versions |


## Privacy

- **User logins** in the public version of `WSP_user_sync.user.js` are anonymized (`user1`…`user5`). For a working installation, substitute your own locally — **do not commit real logins to a public repository**.
- The scripts **do not send data anywhere except the WSP server itself** (`location.origin`). No telemetry, analytics, or external requests.
- All requests go through `GM.xmlHttpRequest`, which bypasses CORS but does not expand access — the script operates within the permissions of your WSP account.

---

## Verified Versions

| Component | Version |
|---|---|
| **WSP** |  V37.0.0.54i |
| **Browser** | Firefox (current) + Tampermonkey |
| **Scripts** | see the table in [Active Scripts](#active-scripts) |

On other versions, functionality is **not guaranteed** — the WSP API and DOM may change without notice.

---

## License

**Unlicense** — see [http://unlicense.org/](http://unlicense.org/).

```
THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
IN NO EVENT SHALL THE AUTHORS BE LIABLE FOR ANY CLAIM, DAMAGES OR
OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE,
ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR
OTHER DEALINGS IN THE SOFTWARE.
```

---

## Disclaimer

The scripts are provided "as is" for personal use on your own WSP installation.  
The author is not affiliated with LLC NPO "Centr-Proton" and is not responsible for the consequences of use, including (but not limited to) data loss, server malfunction, or other incidents.