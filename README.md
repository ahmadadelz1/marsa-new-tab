# Marsa New Tab

A private new tab page for Chrome and Edge: clock, search, shortcuts, folders, a to-do list and notes. No developer server, no ads, no tracking.

**[Get it from the Chrome Web Store](https://chromewebstore.google.com/detail/ckaknmhgdaplhfoaaikpmcemlpiennhc)** · [Website](https://ahmadadelz1.github.io/marsa-new-tab/) · [Privacy policy](https://ahmadadelz1.github.io/marsa-new-tab/privacy.html)

![The new tab page](store/images/1-home.png)

| | |
|---|---|
| ![Tasks, reminders and notes](store/images/2-tasks-and-reminders.png) | ![A folder](store/images/3-folders.png) |
| ![Adding a shortcut](store/images/4-add-a-shortcut.png) | ![Settings](store/images/5-make-it-yours.png) |
| ![Searching several places](store/images/6-search-several.png) | ![Backup](store/images/7-backup.png) |

## What it does

**Shortcuts**
- Bundled logos, letters, emoji, your own picture or a picture link
- Folders by dropping one icon on another; drag to rearrange, in folders and across pages
- Several pages with five animations, and five ways for the page to appear

**Search**
- The browser's own engine or 60 others, including 3D model, texture, design, graphics, font and icon sites, or several at once with Ctrl+click
- Add your own sites and categories, drag categories and sites into your order, search a whole group with Select all, fold groups and hide what you don't use

**Tasks and notes**
- Beside the page, on either side, at the width you drag them to
- Due dates, details, subtasks, editing, rearranging and Undo
- Reminders with a choice of sounds and snooze buttons
- Optional two-way sync with a Google Tasks list, with a Sync now button

**Your look**
- Six wallpapers or your own, with darkening and blur
- Clock, date, fonts, colors and icon sizes
- Weather beside the clock, by [Open-Meteo](https://open-meteo.com/) (CC BY 4.0), off until you choose a city

**Backup**
- Automatic backup to your own Google Drive after every change, even with no tab open
- Or a folder on the computer, or a file
- Import shortcuts and folders from an Infinity New Tab backup

A short tour greets new users, and each update lists what's new.

## Install from this repository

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
| `alarms` | Task reminders, the Google Tasks check and retrying a Drive backup |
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

Google sign-in needs a client ID: [docs/SETUP-GOOGLE.md](docs/SETUP-GOOGLE.md). Store texts: [Chrome](store/LISTING.md), [Edge](store/EDGE.md).

Site icons come from [Simple Icons](https://simpleicons.org) (CC0). Logos belong to their owners. This project is independent and not connected to Infinity New Tab.
