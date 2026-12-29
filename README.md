# Marsa New Tab

A private new tab page for Chrome and Edge: clock, search, shortcuts, pages, folders, a to-do list and notes. No server, no ads, no tracking.

![The new tab page](store/images/1-home.png)

## Install from this folder

1. Download the repository and keep the `extension` folder somewhere permanent.
2. Open `chrome://extensions` or `edge://extensions` and turn on **Developer mode**.
3. Drag the `extension` folder onto the page, or click **Load unpacked** and choose it.

## What it does

- Shortcuts with bundled logos, letters, emoji, your own picture or a picture link
- Folders by dropping one icon on another, and pages with six animations, plus five ways for the page to appear
- Search with the browser's own engine or 29 others, or several at once with Ctrl+click
- Adjustable clock, date, icon names, wallpaper, darkness and blur
- Current weather beside the clock, by [Open-Meteo](https://open-meteo.com/) (CC BY 4.0), off until you choose a city
- To-do list and notes beside the page: together, on separate sides, or just one of them, at the width you drag them to. Drag either by its title to change sides. Tasks can be edited and rearranged, with confetti and sound when they are done
- Shortcuts and folders from an Infinity New Tab backup file
- Backup to a file, to a folder on the computer, or to your own Google Drive
- Due dates, reminders and subtasks, with optional two-way Google Tasks sync
- A short tour for new users, and a list of what's new after each update

## Permissions

| Permission | Why |
|---|---|
| `storage` | Saves your setup in the browser |
| `search` | Searches with the engine the browser is set to |
| `identity` | Opens Google sign-in, only if you choose it |
| `alarms` | Task reminders and the Google Tasks check |
| `notifications` | Optional, asked for when you want task reminders |
| `offscreen` | Plays the reminder sound |
| All websites (optional) | Asked for only if you use icon detection or a picture link |

See [PRIVACY.md](PRIVACY.md).

## Develop

```sh
npm install
npm run build     # regenerate icons, wallpapers and the manifest
npm test          # needs Chromium; set CH to its path
npm run package   # makes dist/store.zip and dist/developer.zip
```

Google sign-in needs a client ID: [docs/SETUP-GOOGLE.md](docs/SETUP-GOOGLE.md). Store listing: [store/LISTING.md](store/LISTING.md).

Site icons come from [Simple Icons](https://simpleicons.org) (CC0). Logos belong to their owners. This project is independent and not connected to Infinity New Tab.
