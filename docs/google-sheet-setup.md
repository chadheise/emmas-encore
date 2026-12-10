# Setting up the Google Sheet backend

This guide connects Emma's Encore to a Google Sheet. After setup, the diary lives in the sheet, every device stays in step, edits can be made in the app or in the sheet, and the site asks for a password. It takes about 15 minutes, and nothing needs to be installed.

There are four parts:

1. [Add the script to the sheet](#1-add-the-script-to-the-sheet)
2. [Publish it as a web app](#2-publish-it-as-a-web-app)
3. [Deploy the app](#3-deploy-the-app)
4. [Unlock each device](#4-unlock-each-device)

Do parts 1 and 2 signed in to **Emma's** Google account, so she owns both her data and the script that syncs it.

## 1. Add the script to the sheet

1. Open the Google Sheet. (Any new, empty sheet works. Name it something like _Emma's Encore_.)
2. Choose **Extensions → Apps Script**.
3. Delete everything in `Code.gs`. Paste in the whole of [`apps-script/Code.gs`](../apps-script/Code.gs) and click **Save** (💾).
4. In the function menu next to **Run**, choose **setup**, then click **Run**.
5. Google asks for permission:
   1. Click **Review permissions** and choose the account.
   2. Click **Advanced**, then **Go to … (unsafe)**, then **Allow**.

   It says "unsafe" only because the script is your own and isn't published by Google. The permission should read _"View and manage spreadsheets that this application has been installed in"_, which covers only this one sheet. If it asks for **all** your spreadsheets instead, the pasted code is out of date: paste in the current `Code.gs`, which starts with an `@OnlyCurrentDoc` line.

6. Go back to the sheet's tab and **reload** it. You should now see:
   - a **Shows** tab with headings, dropdowns and checkboxes
   - an **Encore** menu next to _Help_

   There is also a hidden **\_sync** tab. Leave it alone. A **Settings** tab appears after the first sync.

7. Choose **Encore → Set sync password…** and choose a password of at least 8 characters. A short phrase is easy to remember.

## 2. Publish it as a web app

1. In the Apps Script tab, choose **Deploy → New deployment**.
2. Click the ⚙️ gear next to _Select type_ and choose **Web app**.
3. Set:
   - **Execute as:** Me
   - **Who has access:** Anyone

   "Anyone" means anyone with the link can _call_ the script. The script returns nothing without the password, and the sheet stays private.

4. Click **Deploy**. Copy the **Web app URL**. It looks like `https://script.google.com/macros/s/…/exec`. This is the **sync link**.
5. Optional check: open the sync link in a browser. It should say _"Emma's Encore sync is running."_

## 3. Deploy the app

The site is built and published to GitHub Pages by `.github/workflows/deploy.yml` on every push to `main`.

1. **Add the sync link to the repository:**
   1. On GitHub, go to the repository's **Settings → Secrets and variables → Actions**.
   2. Open the **Variables** tab and click **New repository variable**.
   3. Set **Name** to `VITE_SHEET_URL` and **Value** to the sync link, then click **Add variable**.
2. **Check that Pages is on:** **Settings → Pages → Build and deployment → Source** should be **GitHub Actions**.
3. **Build the site:** push or merge to `main`. If the code is already on `main`, go to **Actions → Test & deploy → Run workflow**. A build made before the variable existed has no sync link in it, so it must run again.

With the sync link built in, the site opens on a password screen until it's unlocked.

> **No GitHub step?** On any single device you can skip this part. Open **Settings → Google Sheet sync** in the app and paste in the sync link and password. The site won't show the password screen to visitors in that case.

## 4. Unlock each device

1. Open the site and enter the password.
2. **The first unlock copies the diary into the sheet,** along with her name, categories and goals (into the **Settings** tab). Check that the **Shows** tab has filled in.
3. On each other phone or laptop, open the site and enter the password once. It stays unlocked on that device.
4. Do a quick two-way test:
   - Change a rating in the sheet, then tap **Sync now** in the app (**Settings → Google Sheet sync**). The new rating should appear.
   - Log a show in the app. A new row should appear at the bottom of the sheet within a few seconds.

On an Android phone, open the site in Chrome and choose _Install the app_ in Settings (or ⋮ → _Add to home screen_) so it opens like an app. On an iPhone, use Safari's Share → _Add to Home Screen_.

## Everyday use

- **Edit in either place.** The app syncs when it's opened, when it comes back to the front, every 5 minutes while it's open, and a moment after each change.
- **In the sheet:**
  - Edit any cell in the Shows tab. Every detail the app records has a column, from _Cast_ and _Running time (mins)_ to the four part-scores (_Story score_, _Music score_…). Status, rating, category, format, ticket and time have dropdowns, and favourite, _Understudy on_, _Work in progress_ and _Screening_ are checkboxes. _With_, _Tags_ and _Origin_ are comma-separated. Ratings and part-scores can be typed as `7.5`, `7½` or `10+`, and dates as `14/03/2026`.
  - Add a show by filling in a new row. Only _Show_ is needed. Give it a _Date_ or _Year_. A blank _Status_ means Seen.
  - Delete a show by deleting its row.
  - Copying a row is fine, for example to log a second visit. The copy gets its own ID.
  - **Encore → Sort by date** tidies the order. Syncs never re-sort the sheet, so shows logged in the app are added at the bottom.
- **If both places changed the same show,** the newer change wins.
- **The Settings tab** holds her name (shown on the year in review), her categories (comma-separated) and one row per yearly goal, like `Goal for 2027 | 50`. Edit the _Value_ column; add a goal row for a new year. Changes reach every device at its next sync. Settings that belong to one device, like dark mode, stay in the app.

## Looking after it

| Task                              | How                                                                                                                                                                                                                                                                                                           |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Change the password               | In the sheet: **Encore → Set sync password…**. Each device then asks for the new one.                                                                                                                                                                                                                         |
| Lock a device (e.g. a lost phone) | Change the password. To lock one device you still have, use **Settings → Google Sheet sync → Lock this device**.                                                                                                                                                                                              |
| Undo a mistake in the sheet       | **File → Version history → See version history**, then restore an earlier version.                                                                                                                                                                                                                            |
| Install a newer `Code.gs`         | Paste in the new code and **Save**. Then **Deploy → Manage deployments → ✏️ → Version: New version → Deploy**. The sync link stays the same. **Don't** use _New deployment_ for an update: it makes a new link, and the app stops syncing until `VITE_SHEET_URL` is set to that link and the site is rebuilt. |
| Find the sync link                | It's the `VITE_SHEET_URL` repository variable on GitHub, and it's listed in Apps Script under **Deploy → Manage deployments**.                                                                                                                                                                                |
| Repair the sheet's columns        | **Encore → Set up / repair sheet** puts back missing headings, dropdowns and checkboxes.                                                                                                                                                                                                                      |

**Please don't:**

- rename the column headings (or the _Setting_ names in the Settings tab)
- delete the hidden **ID** column
- edit the hidden **\_sync** tab

Reordering columns and adding your own columns is fine; the script leaves your own columns alone. Hiding a column you don't use is fine too. If you delete one, its details are kept in the app and **Encore → Set up / repair sheet** brings the column back, filled in at the next sync.

Clearing the whole Shows tab deletes every show from every device at their next sync. If that happens, restore the sheet from **Version history**.

## Troubleshooting

| What you see                                              | What to do                                                                                                                        |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| "That password isn't right."                              | Check the password. To reset it, use **Encore → Set sync password…** in the sheet.                                                |
| "No sync password has been set yet."                      | In the sheet, choose **Encore → Set sync password…**.                                                                             |
| "The sync link didn't answer like Emma's Encore expects." | The link must be the **Web app URL** ending in `/exec`, not the sheet's own address. Check the deployment's access is **Anyone**. |
| "The sheet is missing its 'ID' column" (or 'Show')        | A heading was renamed or deleted. Choose **Encore → Set up / repair sheet**.                                                      |
| No **Encore** menu in the sheet                           | Reload the sheet. If it's still missing, run **setup** again from Apps Script.                                                    |
| The site doesn't ask for a password                       | The build doesn't include the sync link. Check the `VITE_SHEET_URL` variable, then re-run **Actions → Test & deploy**.            |
| Edits in the sheet don't show in the app                  | Tap **Sync now**. If the badge at the top says _Sync issue_, tap it to see the message.                                           |

## How it works

[`apps-script/Code.gs`](../apps-script/Code.gs) is attached to the sheet and published as a web app. When the app syncs, it sends the password and its shows. The script merges them with the sheet and returns the merged diary.

- The hidden **\_sync** tab is a snapshot of every show as of the last sync. Comparing the **Shows** tab with that snapshot tells the script what changed in the sheet:
  - a row that differs was edited
  - a row with no ID is new
  - a show that's missing was deleted
- Editing a row stamps its **Last changed** cell, so the newer of a sheet edit and an app edit wins.
- When a newer script adds a column, the sync fills it in from the app the first time instead of treating the empty cells as cleared. (The \_sync tab notes which columns it has synced.)
- The **Settings** tab is merged one setting at a time: a setting changed in the app since that device's last sync wins; otherwise the sheet's value does.
- Deletes are remembered, so a device that was offline won't bring a deleted show back.

## Privacy

- **The password protects the data.** Without it, the script returns nothing. The sheet stays private to its owner's Google account. Each device remembers the password after its first unlock.
- **The app's code is still public.** It's served by GitHub Pages and stored in this repository unless the repository is made private. Her diary isn't part of the app; a new device gets it from the sheet once the password is entered. (Older versions of the repository included a copy of her 2023–2026 list, so it is still in the repository's history.)
- **Shared year-in-review links still work without the password,** because they carry only the summary she chose to share.
