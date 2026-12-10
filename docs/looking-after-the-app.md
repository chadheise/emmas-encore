# Looking after Emma’s Encore

This is your guide to owning the app: where everything lives, how to change your diary, how to get the app itself changed with the help of an AI assistant, and what to do if something goes wrong. You don't need to know how to code.

## Where everything lives

There are four pieces, and all of them are free.

| Piece               | Where                                                                   | What it is                                                                                                                              |
| ------------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| **Your diary**      | Your Google Sheet (it's in your Google Drive)                           | The real record of every show. The **Shows** tab has one row per show; the **Settings** tab has your name, categories and yearly goals. |
| **The app**         | Your website address (on GitHub: the repository's **Settings → Pages**) | What you open on your phone. It keeps a copy of your diary so it works offline, and syncs with the sheet.                               |
| **The code**        | Your repository on GitHub                                               | The instructions that make the app. When it changes, GitHub checks it and updates the app by itself, in about 5 minutes.                |
| **The sync script** | Inside your sheet: **Extensions → Apps Script**                         | A small program that lets the app and the sheet talk to each other. It rarely changes.                                                  |

## Changing your diary

You can change your shows **in the app or in the sheet**, whichever is easier. Every device catches up within a few minutes.

- **In the sheet** is handy for fixing lots of things at once: a misspelt venue, prices for a whole year, adding cast names. Every detail the app records has its own column.
- **Your settings** (your name, categories and yearly goals) are in the **Settings** tab. Change the _Value_ column. For a new year's goal, add a row like `Goal for 2027` with the number next to it.
- **Undo anything** in the sheet with **File → Version history → See version history**, then restore an earlier version. Google keeps every version.
- **A spare copy:** now and then, use **File → Download → Microsoft Excel** in the sheet, or **Settings → Backup (JSON)** in the app, and keep the file somewhere safe.

The full details, including what not to touch, are in [google-sheet-setup.md](google-sheet-setup.md#everyday-use).

## Changing the app itself

You can ask an **AI coding assistant** to make changes for you: a new stat, a different colour, a new field on the form, a fix for something that's annoying you. Choose one that can work with a **GitHub repository** (several can, and some have a free option). Connect it to your repository when it asks.

The repository has a file called `AGENTS.md` that most AI assistants read by themselves. It tells them how the app works, that you're not a programmer, to explain things in plain English, to run the checks, and to keep things simple and free. You don't need to explain any of that.

### How to ask

Say **what you see now, what you'd like instead, and where in the app**. The clearer the picture, the better the result. For example:

> On the Stats page, under Money, I'd like to see how much I've spent on each theatre this year, most expensive first.

> When I log a show, I'd like a "Saw it with my sister" button that fills in the "Went with" field with Lucy.

> The diary search doesn't find shows when I type the cast name in lower case. Please fix it.

Ask for one thing at a time. If the assistant asks you a question, answer it in your own words; there are no wrong answers.

### What happens next

1. The assistant changes the code and runs the app's checks (hundreds of small automatic tests that make sure everything still works).
2. It saves the change to GitHub. Depending on the assistant, it either saves it straight away or opens a **pull request**, which is a proposed change waiting for your OK. For a pull request, open the link it gives you and press **Merge pull request**, then **Confirm merge**.
3. GitHub runs the checks again. **If they all pass, your app updates by itself** in about 5 minutes. If any fail, the app stays exactly as it was.
4. Close and reopen the app on your phone. (An installed app sometimes needs opening twice to pick up a change.) Try out the change.

You can see the checks under the **Actions** tab on GitHub: a green tick means done and live, an orange dot means still running, and a red cross means something failed (see below).

## If something goes wrong

| What happened                                                                                                         | What to do                                                                                                                                                            |
| --------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A change isn't what you wanted                                                                                        | Tell the assistant what's wrong and ask it to fix it, or ask it to **undo the change**. For a merged pull request, GitHub also has a **Revert** button on its page.   |
| A red cross on GitHub, or an email saying a run failed                                                                | Don't worry: the app hasn't changed. Copy the link to the failed run (**Actions** tab, click the red one) and give it to the assistant: "This failed, please fix it." |
| It fails with a message about something "deprecated" or "no longer supported", even though you didn't change anything | Now and then GitHub retires the old tools the checks use. Give the assistant the link and ask it to update them. This is normal upkeep, maybe once a year.            |
| The app says _Sync issue_                                                                                             | Tap it to see the message, then look it up in the [troubleshooting table](google-sheet-setup.md#troubleshooting).                                                     |
| Shows have gone missing or look wrong                                                                                 | Restore the sheet from **File → Version history**. The app catches up at its next sync.                                                                               |
| You've forgotten the password                                                                                         | In the sheet, choose **Encore → Set sync password…** and pick a new one. Each device then asks for it once.                                                           |

## Updating the sync script

You only need this when the assistant tells you it changed the sync script (`apps-script/Code.gs`). Changing the file on GitHub doesn't update the copy in your sheet, so:

1. On GitHub, open `apps-script/Code.gs` and click the **Copy raw file** button (two overlapping squares, top right of the file).
2. Open your sheet and choose **Extensions → Apps Script**.
3. Click into `Code.gs`, select everything (Ctrl+A, or ⌘A on a Mac), and paste over it. Click **Save** (💾).
4. Choose **Deploy → Manage deployments**. Click the pencil ✏️, set **Version** to **New version**, and click **Deploy**.

   ⚠️ Use _Manage deployments_, **not** _New deployment_. A new deployment gives a new sync link, and the app would stop syncing until the link is changed on GitHub too.

5. Open the app and tap **Sync now** in **Settings → Google Sheet sync**. If Google asks for permission again, allow it as you did the first time.

## Good to know

- **Keep it simple and free.** If an assistant suggests a new service, a server, a database or a paid plan, you almost certainly don't need it. Ask it for a way that keeps using GitHub and your Google Sheet.
- **In the sheet, please don't** rename column headings, delete the hidden ID column, or edit the hidden \_sync tab. Adding your own columns, moving columns and hiding them are all fine.
- **What costs money:** nothing, except possibly the AI assistant. You only need one when you want a change, so a free plan or a single month of a paid one is plenty.
- **Your accounts:** you need your **Google account** (it owns the sheet and the sync script) and a free **GitHub account** (it owns the code and the website). Nobody else needs access to either.
- **Using a computer helps.** You can merge pull requests and paste the sync script on a phone, but it's easier on a laptop.
