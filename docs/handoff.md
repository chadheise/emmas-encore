# Handing Emma’s Encore over to Emma

A one-time checklist for handing the app to Emma, so that she owns every piece and nobody else is needed. When every step is done, **delete this file** (the last step says how). Everything that stays useful afterwards is in [looking-after-the-app.md](looking-after-the-app.md) and [google-sheet-setup.md](google-sheet-setup.md).

**Before the handover:**

| Piece            | Owned by                                                     |
| ---------------- | ------------------------------------------------------------ |
| The Google Sheet | Emma                                                         |
| The sync script  | Inside Emma's sheet, but **published from Chad's account**   |
| The code         | Chad's GitHub account                                        |
| The website      | `chadheise.github.io/emmas-encore`, built from Chad's GitHub |

**After:** all four are Emma's, and the website is at `<her-github-username>.github.io/emmas-encore`.

The order matters. The sync moves first, while the website is still at its old address, so every detail of her diary and settings is safe in the sheet before the address changes. Allow about an hour in total. Emma needs a computer for parts 2, 6 and 7.

**What you need:**

- Emma: her Google account (the one that owns the sheet), the sync password, and an email address for a new GitHub account.
- Chad: admin access to the GitHub repository and the sheet.

Nothing in these steps deletes data. If anything goes wrong, the diary is in the sheet (**File → Version history** can restore it) and on her phone.

---

## Part 1 · Chad: put the latest version live

1. Merge the handover changes into `main` on GitHub.
2. Open the **Actions** tab and wait for **Test & deploy** to show a green tick (about 5 minutes).

The app keeps working through the old sync script until part 3. The new script it needs comes in part 2.

## Part 2 · Emma: publish the sync script from her own account

The sync script runs as whoever published it. Right now that's Chad. In this part Emma publishes her own copy. Her sheet, the password and the hidden `_sync` tab all stay as they are.

### Get the latest script

1. On a computer, open the repository on GitHub and go to the file `apps-script/Code.gs`.
2. Click the **Copy raw file** button (two overlapping squares, at the top right of the file). The whole script is now copied.

### Put it into the sheet

3. Open the Google Sheet. Check the round picture at the top right is **Emma's** account. If not, click it and switch to her account.
4. In the sheet's menu, choose **Extensions → Apps Script**. The script editor opens in a new tab.
5. On the left, click **Code.gs** if it isn't already open.
6. Click anywhere in the code, select all of it (**Ctrl+A** on Windows, **⌘A** on a Mac), and paste (**Ctrl+V** or **⌘V**). The new script replaces the old one.
7. Click the **Save** icon (💾) above the code.

### Allow it to run as Emma

8. Above the code, next to **Run** and **Debug**, there's a menu with a function name in it. Choose **setup**.
9. Click **Run**.
10. A box says **Authorization required**. Click **Review permissions**.
11. Choose Emma's Google account.
12. A page says **Google hasn't verified this app**. That's expected: the script is her own, not something Google publishes. Click **Advanced**, then **Go to Emma's Encore (unsafe)** (the name may differ slightly).
13. Read what it asks for. It should be to _see, edit, create and delete the spreadsheet it is installed in_ (just this sheet). If there are checkboxes, tick them all (or **Select all**). Click **Allow**, or **Continue**.

    If it asks for access to **all** her spreadsheets, the old script is still there: go back to step 1 and paste again.

14. At the bottom, the **Execution log** should end with **Execution completed**. Setup doesn't ask for a password, because one is already set.

### Publish it

15. At the top right, click **Deploy → New deployment**.
16. Next to **Select type**, click the gear ⚙️ and choose **Web app**.
17. Fill in:
    - **Description:** `Emma's sync`
    - **Execute as:** **Me (Emma's email address)**
    - **Who has access:** **Anyone**

    "Anyone" only means anyone with the link can _knock_. The script gives nothing away without the password, and the sheet stays private.

18. Click **Deploy**. If Google asks for permission again, repeat steps 10–13.
19. Under **Web app**, there's a **URL** ending in `/exec`. Click **Copy**. This is her new **sync link**.
20. Optional check: paste the link into a new browser tab. It should say _Emma's Encore sync is running._
21. Send the link to Chad. It isn't secret on its own, because the password protects the data.

This is the only time to choose **New deployment**. From now on, to update the script she uses **Deploy → Manage deployments → ✏️ → New version** (see [looking-after-the-app.md](looking-after-the-app.md#updating-the-sync-script)), so the link never changes.

## Part 3 · Chad: point the app at Emma's sync link

1. On GitHub, open the repository's **Settings → Secrets and variables → Actions**, then the **Variables** tab.
2. Next to `VITE_SHEET_URL`, click the pencil ✏️. Replace the value with Emma's link from part 2 and click **Update variable**.
3. Go to **Actions → Test & deploy → Run workflow**, keep the branch as `main`, and click **Run workflow**.
4. Wait for the green tick (about 5 minutes).

## Part 4 · Emma: check the sync, on every device

1. On her phone, close the app and open it again. Do this twice: the first time it fetches the new version, the second time it runs it.
2. If it asks for the password, enter the same one as before.
3. Go to **Settings → Google Sheet sync** and tap **Sync now**. It should say it synced just now.
4. Open the sheet and check:
   - The **Shows** tab has new columns at the right-hand end (_Closes_, _Origin_, _Cast_, … _Staging score_), filled in for shows that have those details.
   - There's a new **Settings** tab with her name, categories and a row for each yearly goal.
5. Do steps 1–3 on **every other phone, tablet or laptop** she uses the app on, while it's still at the old address. This puts anything that was only on that device into the sheet.

## Part 5 · Chad: retire the old sync script

1. Open the sheet with Chad's account and choose **Extensions → Apps Script**.
2. Click **Deploy → Manage deployments**.
3. On the left are the active deployments. Select **Chad's** (the older one, not _Emma's sync_). If you're unsure which one it is, the one whose web app URL is **not** Emma's new link is Chad's.
4. Click **Archive**, then confirm.
5. Check: the app on Emma's phone still syncs (**Sync now**), and the old link now shows an error.
6. Emma, optional: in the sheet, click **Share** and remove Chad's access.

## Part 6 · Move the code and website to Emma's GitHub

### Emma: make a GitHub account

1. Go to [github.com/signup](https://github.com/signup) and create a free account with her email.
2. Choose the username carefully: it becomes part of the website address (`<username>.github.io/emmas-encore`).
3. Confirm the email address. If GitHub asks her to set up two-factor authentication, follow its steps (an authenticator app or passkey on her phone is easiest).
4. Send Chad the username.

### Chad: transfer the repository

5. In the repository, open **Settings**. On the **General** page, scroll to the **Danger Zone** at the bottom.
6. Click **Transfer** (_Transfer ownership_).
7. Choose to transfer to a username and type Emma's. Type the repository's name to confirm, then click **I understand, transfer this repository**.
8. GitHub emails Emma. **Emma:** open the email and accept the transfer.

After the transfer, Chad no longer has access unless Emma adds him (repository **Settings → Collaborators**). If he keeps a copy of the code on his computer, it still points at the old address, so he can delete it or point it at the new one.

### Emma: turn the website back on

9. In the repository (now under her account), open **Settings → Pages**. Under **Build and deployment → Source**, choose **GitHub Actions** if it isn't already chosen.
10. Open **Settings → Secrets and variables → Actions → Variables**. Check `VITE_SHEET_URL` is there with her sync link. If it's missing, click **New repository variable**, set the name to `VITE_SHEET_URL`, paste her link as the value, and click **Add variable**.
11. Open the **Actions** tab. If GitHub asks whether to enable workflows, click the green button to enable them.
12. Click **Test & deploy** on the left, then **Run workflow → Run workflow**. Wait for the green tick (about 5 minutes).
13. Back in **Settings → Pages**, the new address is shown at the top: `https://<her-username>.github.io/emmas-encore/`. Open it to check. Bookmark it.

## Part 7 · Emma: move each device to the new address

The old address stops working once the repository has moved. The new address is a different website as far as the phone is concerned, so each device starts fresh and gets the diary from the sheet.

On her **Android phone**:

1. Open Chrome and go to the new address.
2. Enter the sync password. The diary appears from the sheet within a few seconds.
3. Go to **Settings** and tap **Install the app** (or Chrome's ⋮ menu → **Add to home screen**).
4. Remove the old app from the home screen: press and hold its icon, then choose **Uninstall** (or **Remove**).
5. Choose light or dark mode again, and the poster setting, if she'd changed them. Those belong to one device, so they don't come from the sheet.

On any **other device**, do the same: open the new address, enter the password, and on an iPhone use Safari's Share → **Add to Home Screen**.

## Part 8 · Emma: try a change with an AI assistant (optional)

1. Choose an AI coding assistant that can work with a GitHub repository, and connect it to the `emmas-encore` repository when it asks.
2. Ask for something small, to see how it goes. For example:

   > On the Settings page, please add a line at the bottom that says "Made with love for Emma".

3. Follow [looking-after-the-app.md](looking-after-the-app.md#changing-the-app-itself) from there.

## Part 9 · Finish: remove this checklist

Ask the AI assistant (or do it on GitHub by opening the file and clicking the 🗑 bin icon):

> The handover is finished. Please delete docs/handoff.md and remove any links to it.

## A note on privacy (no action needed)

The repository is public, as GitHub Pages needs on a free account. Her diary isn't in the code any more, but an older version included a copy of her 2023–2026 list, so it's still in the repository's history. If that matters to her, an AI assistant can explain the options; the simplest is to leave it.
