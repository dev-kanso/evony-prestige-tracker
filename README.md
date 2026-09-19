# Evony Prestige Tracker

A browser-based prestige and stamina tracker for **Evony: The King's Return**.

Log monster kills as you make them, watch prestige climb toward a goal you set, and see what each
kill actually costs in stamina once your march generals are taken into account.

**Live tool:** <https://warden-cmyk.github.io/evony-prestige-tracker/>

Everything runs client-side. There is no account, no server, and no telemetry — your ledger is
stored in your own browser via `localStorage`.

---

## Features

- **Prestige dashboard** — current prestige, prestige from monsters, stamina spent, and progress
  toward a goal you choose. The progress label keeps counting past 100% once you overshoot.
- **Monster search** — type-ahead search across the full monster table, with arrow-key navigation
  and <kbd>Enter</kbd> / <kbd>Tab</kbd> to select.
- **March setup** — pick a lead and assistant general to apply their combined stamina reduction to
  every calculation. Invalid pairings (the same general twice, or Nathanael Greene together with
  Maria Theresa) are flagged rather than silently miscalculated.
- **Kill ledger** — a sortable, editable table of everything you've killed. Sort by name, kills,
  prestige, stamina, or prestige-per-stamina efficiency. Rows naming an unknown monster are
  highlighted so they're easy to spot.
- **Statistics** — unique monsters, total kills, total prestige, and average prestige per kill.
- **Backup and share** — export the ledger as CSV, download a JSON backup, or copy the table
  straight to the clipboard. All three apply the same stamina reduction shown on screen.

## Monster and general data

Game data lives in two standalone files so it can be updated without touching application logic:

| File          | Contents                                                                       |
| ------------- | ------------------------------------------------------------------------------ |
| `monsters.js` | 59 monsters — name, type, level, stamina cost, prestige, alliance points/honor |
| `generals.js` | Generals that reduce march stamina, with the slots each one can fill           |

`monsters.js` derives a `prestige / stamina` efficiency value for each entry on load, which powers
the "Best Prestige/Stamina" sort.

To add or correct an entry, edit the relevant file and keep the existing object shape. Every monster
needs a unique `name`, a positive `stamina`, and a `prestige` value; every general needs a unique
`id`, a `reduction` percentage, and a `roles` array containing `"lead"`, `"assistant"`, or both.

## Usage

1. Set your **Prestige Goal**.
2. Choose your **Lead General** and **Assistant General** under March Setup. A general assigned to
   one slot is removed from the other, since they can't hold both.
3. Search for a monster and press **+1 Kill** or **+6 Kills**. Repeat as you farm.
4. Track progress on the dashboard, or refine individual rows directly in the ledger.

Use **Clear All** to reset the ledger. Because data is per-browser, a different browser, device, or
private window starts from an empty ledger — take a JSON backup before clearing anything you want
to keep.

## Running locally

The project is a static site with no build step and no dependencies. Any static file server works:

```bash
git clone https://github.com/warden-cmyk/evony-prestige-tracker.git
cd evony-prestige-tracker

# Python
python3 -m http.server 8000

# or Node
npx serve .
```

Then open <http://localhost:8000>.

Opening `index.html` directly from the filesystem mostly works, but serving over HTTP is
recommended — clipboard access requires a secure context, so **Copy Table** will fall back to a
message under `file://`.

## Project structure

```
index.html          markup and page layout
style.css           tool-specific styles; imports the shared theme
assets/theme.css    shared Evony Tools design system (vendored locally)
app.js              application logic: state, calculations, ledger, exports
monsters.js         monster dataset
generals.js         general dataset
```

`assets/theme.css` is a local copy of the design system shared across the Evony Tools family. It is
vendored rather than linked cross-origin so this repository stays independently deployable.

## Technology

Plain HTML, CSS, and JavaScript — no framework, bundler, or package manager. The only external
resource is the Google Fonts stylesheet for Cinzel, Inter, and IBM Plex Mono.

## Deployment

Deployed to GitHub Pages from the repository root by the workflow in
`.github/workflows/deploy.yml`, which publishes on every push to `main`.

To deploy your own copy, fork the repository and set **Settings → Pages → Source** to
**GitHub Actions**. No build configuration is required.

## Contributing

Issues and pull requests are welcome, particularly corrections to the monster and general data.
Please keep changes focused, match the existing code style, and confirm the page still loads and
calculates correctly before opening a pull request.

## Related tools

Part of the Evony Tools family:

- [Evony Tools](https://warden-cmyk.github.io/evony-tools/)
- [Resource Advisor](https://warden-cmyk.github.io/evony-resource-advisor/)
- [Defense Planner](https://warden-cmyk.github.io/evony-defense-planner/)
- [Boss Predictor](https://warden-cmyk.github.io/evony-boss-predictor/)

## License

Released under the [MIT License](LICENSE).

## Disclaimer

An unofficial, fan-made tool. Not affiliated with, endorsed by, or sponsored by TG Inc. or the
developers of Evony: The King's Return. All game names and related marks belong to their respective
owners. Game values may change between updates — verify anything critical in-game.
