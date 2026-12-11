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

**How it runs:** there are three parts, and only one hand-over in each direction. Each part says who does it, and talks to that person as “you”.

1. **Emma, on her own, whenever suits her** (about 30 minutes, on a computer): sync every device, make a GitHub account, publish her own copy of the sync script. Then she sends Chad **one message** with her sync link and her GitHub username.
2. **Chad, in one sitting** (about 20 minutes): switch the app to her sync link, retire his old script, and hand the code over to her. Then he tells Emma it's done.
3. **Emma, on her own** (about 20 minutes, on a computer, then on each device): accept the code, turn the website on at its new address, and move each device to it.

The order matters. Every device syncs first, while the website is still at its old address, so every detail of her diary and settings is safe in the sheet before the address changes.

**What you need:**

- Emma: a computer, her Google account (the one that owns the sheet), the sync password, and an email address for a new GitHub account.
- Chad: admin access to the GitHub repository and the sheet.

Nothing in these steps deletes data. If anything goes wrong, the diary is in the sheet (**File → Version history** can restore it) and on Emma's devices.

---

## Part 1 · Emma, on your own

### Sync every device

1. On your phone, open the app, go to **Settings → Google Sheet sync** and tap **Sync now**. It should say it synced just now.
2. Do the same on **every other phone, tablet or laptop** you use the app on. This puts anything that was only on that device into the sheet.

From now until part 3, keep each device online when using the app, so anything new syncs straight away.

### Make a GitHub account

3. Go to [github.com/signup](https://github.com/signup) and create a free account with your email.
4. Choose the username carefully: it becomes part of the website address (`<username>.github.io/emmas-encore`).
5. Confirm the email address. If GitHub asks you to set up two-factor authentication, follow its steps (an authenticator app or passkey on your phone is easiest).

### Publish the sync script from your own account

The sync script runs as whoever published it. Right now that's Chad. Here you publish your own copy. Your sheet, the password and the hidden `_sync` tab all stay as they are, and the app keeps syncing through Chad's copy until part 2.

**Get the latest script**

6. On a computer, open the repository on GitHub ([github.com/chadheise/emmas-encore](https://github.com/chadheise/emmas-encore)) and go to the file `apps-script/Code.gs`.
7. Click the **Copy raw file** button (two overlapping squares, at the top right of the file). The whole script is now copied.

**Put it into the sheet**

8. Open the Google Sheet. Check the round picture at the top right is **your** account. If not, click it and switch to your account.
9. In the sheet's menu, choose **Extensions → Apps Script**. The script editor opens in a new tab.
10. On the left, click **Code.gs** if it isn't already open.
11. Click anywhere in the code, select all of it (**Ctrl+A** on Windows, **⌘A** on a Mac), and paste (**Ctrl+V** or **⌘V**). The new script replaces the old one.
12. Click the **Save** icon (💾) above the code.

**Allow it to run as you**

13. Above the code, next to **Run** and **Debug**, there's a menu with a function name in it. Choose **setup**.
14. Click **Run**.
15. A box says **Authorization required**. Click **Review permissions**.
16. Choose your Google account.
17. A page says **Google hasn't verified this app**. That's expected: the script is your own, not something Google publishes. Click **Advanced**, then **Go to Emma's Encore (unsafe)** (the name may differ slightly).
18. Read what it asks for. It should be to _see, edit, create and delete the spreadsheet it is installed in_ (just this sheet). If there are checkboxes, tick them all (or **Select all**). Click **Allow**, or **Continue**.

    If it asks for access to **all** your spreadsheets, the old script is still there: go back to step 6 and paste again.

19. At the bottom, the **Execution log** should end with **Execution completed**. Setup doesn't ask for a password, because one is already set.

**Publish it**

20. At the top right, click **Deploy → New deployment**.
21. Next to **Select type**, click the gear ⚙️ and choose **Web app**.
22. Fill in:
    - **Description:** `Emma's sync`
    - **Execute as:** **Me (your email address)**
    - **Who has access:** **Anyone**

    "Anyone" only means anyone with the link can _knock_. The script gives nothing away without the password, and the sheet stays private.

23. Click **Deploy**. If Google asks for permission again, repeat steps 15–18.
24. Under **Web app**, there's a **URL** ending in `/exec`. Click **Copy**. This is your new **sync link**.
25. Check: paste the link into a new browser tab. It should say _Emma's Encore sync is running._

This is the only time to choose **New deployment**. From now on, to update the script you use **Deploy → Manage deployments → ✏️ → New version** (see [looking-after-the-app.md](looking-after-the-app.md#updating-the-sync-script)), so the link never changes.

### Send Chad one message

26. Send Chad:
    - your new **sync link** (it isn't secret on its own, because the password protects the data), and
    - your **GitHub username**.

    Don't send the sync password.

## Part 2 · Chad, in one sitting

### Point the app at Emma's sync link

1. On GitHub, open the repository's **Settings → Secrets and variables → Actions**, then the **Variables** tab.
2. Next to `VITE_SHEET_URL`, click the pencil ✏️. Replace the value with Emma's link and click **Update variable**.
3. Go to **Actions → Test & deploy → Run workflow**, keep the branch as `main`, and click **Run workflow**.
4. Wait for the green tick (about 5 minutes).
5. Check it syncs: open the app at the old address, close and reopen it twice (the first time fetches the new version, the second runs it), enter the sync password if asked, and tap **Settings → Google Sheet sync → Sync now**. It should say it synced just now. If you don't have the password, ask Emma to do this on her phone and wait for her OK before going on.

### Retire the old sync script

6. Open the sheet with your own Google account and choose **Extensions → Apps Script**.
7. Click **Deploy → Manage deployments**.
8. On the left are the active deployments. Select **yours** (the older one, not _Emma's sync_). If you're unsure which one it is, yours is the one whose web app URL is **not** Emma's new link.
9. Click **Archive**, then confirm.

### Transfer the repository

10. In the repository, open **Settings**. On the **General** page, scroll to the **Danger Zone** at the bottom.
11. Click **Transfer** (_Transfer ownership_).
12. Choose to transfer to a username and type Emma's. Type the repository's name to confirm, then click **I understand, transfer this repository**.
13. Tell Emma it's done, and that GitHub has emailed her.

After the transfer, you have no access until Emma adds you back (part 3, step 7): accept her invitation when it arrives by email. If you keep a copy of the code on your computer, it still points at the old address, so delete it or point it at the new one.

## Part 3 · Emma, on your own

### Accept the code and turn the website back on

1. Open the email from GitHub and accept the transfer.
2. In the repository (now under your account), open **Settings → Pages**. Under **Build and deployment → Source**, choose **GitHub Actions** if it isn't already chosen.
3. Open **Settings → Secrets and variables → Actions → Variables**. Check `VITE_SHEET_URL` is there with your sync link. If it's missing, click **New repository variable**, set the name to `VITE_SHEET_URL`, paste your link as the value, and click **Add variable**.
4. Open the **Actions** tab. If GitHub asks whether to enable workflows, click the green button to enable them.
5. Click **Test & deploy** on the left, then **Run workflow → Run workflow**. Wait for the green tick (about 5 minutes).
6. Back in **Settings → Pages**, the new address is shown at the top: `https://<your-username>.github.io/emmas-encore/`. Open it to check. Bookmark it.

### Let Chad suggest changes

So Chad can still help, give him access to suggest changes. He can't change settings or delete anything, and you can remove him at any time.

7. In the repository, open **Settings → Collaborators** (GitHub may ask for your password or two-factor code).
8. Click **Add people**, type `chadheise`, choose him, and click **Add to repository**. GitHub emails him an invitation.

Chad sends every change as a pull request, just like the AI assistant: you see it on GitHub and press **Merge** when you're happy (see [looking-after-the-app.md](looking-after-the-app.md#what-happens-next)). Nothing goes live until you do.

### Move each device to the new address

The old address stops working once the repository has moved. The new address is a different website as far as your phone is concerned, so each device starts fresh and gets the diary from the sheet.

On your **Android phone**:

9. Open Chrome and go to the new address.
10. Enter the sync password. The diary appears from the sheet within a few seconds.
11. Go to **Settings** and tap **Install the app** (or Chrome's ⋮ menu → **Add to home screen**).
12. Remove the old app from the home screen: press and hold its icon, then choose **Uninstall** (or **Remove**).
13. Choose light or dark mode again, and the poster setting, if you'd changed them. Those belong to one device, so they don't come from the sheet.

On any **other device**, do the same: open the new address, enter the password, and on an iPhone use Safari's Share → **Add to Home Screen**.

### Check the sheet

14. Open the sheet and check:
    - The **Shows** tab has new columns at the right-hand end (_Closes_, _Origin_, _Cast_, … _Staging score_), filled in for shows that have those details.
    - There's a new **Settings** tab with your name, categories and a row for each yearly goal.
15. Optional: click **Share** and remove Chad's access to the sheet.

## Part 4 · Emma: try a change with an AI assistant (optional)

1. Choose an AI coding assistant that can work with a GitHub repository, and connect it to the `emmas-encore` repository when it asks.
2. Ask for something small, to see how it goes. For example:

   > On the Settings page, please add a line at the bottom that says "Made with love for Emma".

3. Follow [looking-after-the-app.md](looking-after-the-app.md#changing-the-app-itself) from there.

## Part 5 · Finish: remove this checklist

Ask the AI assistant (or do it on GitHub by opening the file and clicking the 🗑 bin icon):

> The handover is finished. Please delete docs/handoff.md and remove any links to it.

## A note on privacy, for Emma (no action needed)

The repository is public, as GitHub Pages needs on a free account. Your diary isn't in the code: no dates, ratings, notes or prices. Two things come close:

- An older version included a copy of your 2023–2026 list, so it's still in the repository's history.
- The poster drawings (`src/lib/showArt.ts`) list the titles of about 110 shows, many of them ones you've seen, so someone reading the code could roughly guess part of your diary.

If either matters to you, an AI assistant can explain the options; the simplest is to leave it.
