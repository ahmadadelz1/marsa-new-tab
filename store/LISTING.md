# Chrome Web Store

Dashboard: https://chrome.google.com/webstore/devconsole

## Update the published item
1. Open the item, then **Package**, then **Upload new package**: `UPLOAD-THIS-<version>.zip`.
2. **Store listing:** paste the description below, then replace the screenshots with images 1 to 5.
3. **Privacy practices:** check the justifications and data boxes below.
4. **Save draft**, then **Submit for review**.

**Category:** Workflow & Planning  **Language:** English

## Summary
It comes from the manifest, so there is nothing to type:
```
A private new tab page with a clock, search, shortcuts, folders, to-do list and notes. No ads and no tracking.
```

## Description
```
Make every new tab yours, without handing your data to anyone.

SHORTCUTS
• Add sites from a list of well-known ones, or paste any address
• Drag to arrange, drop one icon on another to make a folder
• Spread shortcuts over several pages
• Use bundled logos, letters, emoji or your own pictures

SEARCH
• Uses the search engine your browser is set to
• Or pick from 60 others, including 3D model, texture, design, graphics, font and icon sites
• Search several at once with Ctrl+click
• Add your own search sites and categories, arrange them in your order, search a whole group at once, and hide what you don't use

TASKS AND NOTES
• A to-do list and notes beside the page, on either side or hidden
• Due dates, details and subtasks
• Reminders with a choice of sounds, snooze buttons and Undo for deleted tasks
• Optional two-way sync with a list in Google Tasks

YOUR LOOK
• Built-in wallpapers or your own, with darkening and blur
• Clock, date, fonts, colors, icon size and roundness
• Page and opening animations
• Current weather in Celsius for the city you choose

BACKUP
• Optional automatic backup to your own Google Drive after every change
• Or back up to a folder on your computer, or save a file
• Coming from Infinity New Tab? Add your icons from its backup file

PRIVACY
No developer server, no ads, no analytics and no tracking. Your setup stays in your browser unless you turn on a backup or sync.
```

## Single purpose
```
Replaces the new tab page with a customizable start page showing the user's shortcuts, search, clock, tasks and notes.
```

## Permission justifications
### storage
```
Saves the user's shortcuts, settings, to-do list and notes in the browser.
```

### unlimitedStorage
```
Icons, the wallpaper picture and notes are kept in local extension storage. Many saved icons with a large wallpaper can pass the normal 10 MB limit, and saving would then fail.
```

### search
```
Sends what the user types in the search bar to the search engine their browser is set to.
```

### identity
```
Opens Google sign-in when the user chooses to back up to their own Google Drive or to sync their to-do list with Google Tasks.
```

### alarms
```
Shows task reminders at the time the user chose, checks Google Tasks for changes if connected, and retries a Google Drive backup that could not be sent.
```

### notifications
```
Optional, requested only when the user wants reminders. Shows a reminder for a task at the date and time the user set.
```

### offscreen
```
Plays the reminder sound the user chose. The background service worker cannot play audio itself.
```

### Host permission (https and http)
```
Optional, requested only when the user turns on icon detection or enters a picture link. Reads the name and icon of a site the user adds, including sites added to the search menu, and the logo of search sites that have none. The site can be any address, so it cannot be listed in advance.
```

## Data usage
Tick these four:
- **Personally identifiable information** (the email address shown after Google sign-in)
- **Authentication information** (the Google access token)
- **Location** (the city chosen for the weather)
- **Website content** (names and icons of added sites, plus notes and tasks, which leave the browser only if the user turns on backup or sync)

Then tick all three certifications. Remote code: **No**.

## Links
- **Homepage / website:** https://ahmadadelz1.github.io/marsa-new-tab/
- **Privacy policy:** https://ahmadadelz1.github.io/marsa-new-tab/privacy.html
- **Support:** https://github.com/ahmadadelz1/marsa-new-tab/issues

## Images
`1-home` to `5-make-it-yours` (1280×800), `icon-128.png`, and `tile-440x280.png` as the small tile.
