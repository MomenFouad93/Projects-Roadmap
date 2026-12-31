# Project Roadmap

Plan equipment and facility projects from URS to release. Works in the browser, installs as an app on a laptop or phone, and saves everything to **one master Excel file on your own device**. No server, no account, nothing is uploaded.

Live app: https://momenfouad93.github.io/Projects-Roadmap/

## How it works
- First **Save** asks where to create the master Excel file. After that the app saves into the same file by itself (every 20 seconds by default, and on Ctrl+S).
- Next time press **Open Excel** (or **Reconnect**). The master file is a normal workbook, so it can also be edited in Excel and reloaded.
- Gantt (drag bars to move or resize), phase matrix, line stops, plan table and actions list.
- **Phases** and **Settings** let you add or reorder phases, teams, companies, stages, colours and custom fields.
- **Export** to PDF, PowerPoint, a web page or an Excel copy. Choose one project, selected machines, selected pages, or everything.

## Browser support
| Browser | Save into the same file | Notes |
|---|---|---|
| Chrome, Edge (desktop) | Yes | Needs one click to reconnect after reopening |
| Safari, Firefox, phones | No | Save downloads the Excel file, Open Excel loads it |

## Privacy
Everything stays in your browser and in your Excel file. The sample data is invented. Do not commit real company data to this public repository.

## Development
Plain HTML, CSS and JavaScript, no build step. Serve the folder with any static server (`python3 -m http.server`) and open `index.html`. Deployed from the `gh-pages` branch.

The team version lives in `team/` (its own link, service worker, cache and version).

The Docs version lives in `ai/`: project folders, document reading, meetings, year showcase, **Import plan** (any Excel plan layout, sized and split into projects, reviewed before import), **Export plan** (plain Excel that imports back) and an **English / Chinese** switch (`ai/js/i18n.js` translates the screen, prints and PowerPoint exports from `ai/js/i18n-zh.js`; the master Excel file stays the same).

Since release 2026.12.31.1 the main app (this folder) runs the Next code: File menu, four tabs per project, management summary, workload, phone screens, folders, meetings, plan import and English / Chinese. It keeps its own storage (`project-roadmap-app`), so work saved by the older main app opens as before; projects made in `next/` can be copied in (File menu, Copy from another version). The older main app is the git tag `classic-2026.12.30.1`.

**Large or small project** (`js/kind.js`): New project shows both types and five questions. One yes to qualification, change control or QA approval, or equipment bought with a URS or FAT means large. A line stop over one day and long or many-department work count only together. Project info changes the type later without losing data.

The Next version lives in `next/`: a parallel copy of the Docs version with a simpler shell (one File menu, four tabs per project, a management summary, team workload, phone screens). It keeps its own browser storage, cache and version (`node tools/bump.js YYYY.MM.DD.N next`); its Chinese text is built with `python3 tools/i18n/build.py next`.

### Releasing (updates reach every installed copy)
Run `node tools/bump.js YYYY.MM.DD.N` before each release (add `main` to release only this folder). Chinese texts for the main app: `python3 tools/i18n/add.py tools/i18n/main_7.json js/i18n-zh.js`. It sets the same version in `sw.js`, `js/update.js` and `version.json` for the main app and the team version. Open copies check `version.json` on start, when the tab or app comes back, and every 20 minutes: an idle copy reloads itself, a busy one shows "A new version is ready / Update now". The version is shown in the top bar (Cairo Digital Plant suite bar, `suite-bar.js`), in Help and in Settings.

### Security
Each `index.html` has a Content-Security-Policy. A new outside address must be added to its `connect-src`. The team version talks only to its own site; the main app, `ai/` and `next/` allow any https address because the AI reader accepts a company gateway. Text from an Excel file or a project folder is data: pass it through `PR.esc` before it goes into HTML. In `team/`, `ai/` and `next/`, `PR.safeIds` (js/core.js) replaces ids that could break out of an attribute.

### Sharing one file
Every save writes a short mark into the Settings sheet (`saveMarks`). In `team/`, `ai/` and `next/`, a file that comes back without your last mark was written over your save (two people in the same second, or a sync clash), so your changes are merged in again. The root worker (`sw.js`) leaves the folders `team/`, `ai/` and `next/` to their own workers.

### Release 2026.12.30.1
Full check of the four versions. Fixed: Docs could write over a master file already in the connected folder; two saves in the same second could lose one; a quotation could replace the machine's lead person with a delivery time; a huge "Shift all dates" froze the app; Discard in a meeting did nothing visible; a false "new version" bar on the first visit; links to a phase with " / " in its name, team names with a comma and untitled actions were lost on reopening; the status column and top bar were cut off on narrow screens; "SAT" read "Saturday" in Chinese.

### Tablets
On an iPad or phone, press and hold a Gantt bar for a moment, then drag it; a quick swipe scrolls.
