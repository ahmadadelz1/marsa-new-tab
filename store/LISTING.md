# Chrome Web Store listing

**Category:** Workflow & Planning  **Language:** English

## Summary
A private new tab page with a clock, search, shortcuts, folders, to-do list and notes. No ads and no tracking.

## Description
Make every new tab yours, without handing your data to anyone.

• Shortcuts and folders: add sites from a list of well-known ones or paste an address, then drag to arrange them.
• Pages: spread shortcuts over several pages with the animation you like.
• Search: uses the search engine your browser is set to. You can pick others, or search several at once.
• To-do list and notes: keep them together, on opposite sides of the page, or show just one. Add due dates, reminders and subtasks.
• Google Tasks: optionally keep the to-do list the same as a list in your Google Tasks.
• Weather: the current temperature beside the clock, for the city you choose.
• Your look: change the wallpaper, blur, clock, date, fonts, colors and sizes.
• Backup: save to a file, a folder on your computer, or your own Google Drive.

There is no server, no account to create, no ads and no tracking. Your setup stays in your browser unless you turn on a backup.

## Single purpose
Replaces the new tab page with a customizable start page showing the user's shortcuts, search, clock, tasks and notes.

## Links
- **Homepage:** https://ahmadadelz1.github.io/marsa-new-tab/
- **Privacy policy:** https://ahmadadelz1.github.io/marsa-new-tab/privacy.html
- **Support:** https://github.com/ahmadadelz1/marsa-new-tab/issues

## Permission reasons
- **storage:** saves the user's shortcuts, settings, tasks and notes in the browser.
- **search:** sends searches to the user's default search engine through the Chrome Search API.
- **identity:** opens Google sign-in when the user chooses to back up to their own Google Drive or to sync their to-do list with Google Tasks.
- **alarms:** shows task reminders at the chosen time and, if Google Tasks is connected, checks for changes every few minutes.
- **notifications (optional):** requested only when the user wants task reminders.
- **offscreen:** plays the reminder sound the user chose, which the background worker can't do itself.
- **Optional host access (https and http):** requested only when the user turns on icon detection or enters a picture link. Used to read the name and icon of a site the user adds. The site can be any address, so it can't be listed in advance.
- **Remote code:** none.

## Data disclosures
Tick **Location** (the city chosen for the weather), **Personally identifiable information** (the email address shown after Google sign-in), **Authentication information** (the Google access token) and **Website content** (the name and icon of sites the user adds, plus notes and tasks, which go to Google Tasks only if the user connects it). Then tick all three certifications: data is not sold, not used for unrelated purposes, and not used for creditworthiness.

## Images
`images/` holds the 128px icon, five 1280×800 screenshots and the 440×280 tile.
