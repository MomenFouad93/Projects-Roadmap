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
