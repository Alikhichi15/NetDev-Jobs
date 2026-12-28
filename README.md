# NetDev Jobs

A mobile-first job board for personal, noncommercial use. The public site reads one local jobs.json. No account, paid hosting, API credentials, database, ad scripts, analytics or payment card are required for visitors. Saved jobs and application flags stay in this browser profile.

## Publish for free using GitHub Desktop

1. Use a free personal GitHub account. On this PC open GitHub Desktop and select **File → Add local repository**. Choose the **NetDev-Jobs** directory inside MyApplication2, never the Android parent folder or Mine. If you downloaded the ZIP, extract it first. If Desktop says this isn't a repository, click **create a repository** and use the extracted folder's name and its parent path so the files sit directly at the repository root. Alternatively run the Git commands below in the extracted folder.
2. Check that the branch is **main**. If there are uncommitted files, commit the project files including the hidden .github/workflows/jobs.yml, package-lock.json and site folder. Exclude node_modules, .tools and all Android files. Click **Publish repository**, name it **NetDev-Jobs**, turn **Keep this code private** off and publish. This makes the project and job snapshots public. Do not add API keys or credentials.
3. On GitHub open the repository → **Settings → Actions → General**. Allow GitHub-owned actions. The workflow requests permission to write the data branch and deploy Pages using the built-in short-lived token. Keep GitHub Actions spending disabled, use only standard runners and do not choose a custom domain or larger runner.
4. Open **Settings → Pages → Build and deployment → Source → GitHub Actions**. No Jekyll template or Pages branch is needed.
5. Go to **Actions → Refresh NetDev Jobs → Run workflow**, select main and click **Run workflow**. The push may already have started a run before Pages was enabled. Rerun it if deployment failed. Wait for green build and publish jobs, then open the address shown under publish or Settings → Pages. For account Alikhichi15 and repository NetDev-Jobs the expected address is https://alikhichi15.github.io/NetDev-Jobs/ after deployment.
6. Pushes to main and manual runs refresh immediately. The scheduled refresh targets minute 56 each UTC hour. Backup checks at minutes 16 and 36 retry if Pages has no snapshot since the latest hourly boundary. GitHub may delay or skip scheduled runs. If the repository moves, update SITE in the workflow. If the schedule is disabled after prolonged inactivity, re-enable it in Actions. Branch policies must allow the workflow to create and update jobs-data. The visible app rechecks jobs.json every five minutes and on resume after 30 seconds.

For an extracted ZIP without Git history, run these commands once from the folder containing package.json before adding to Desktop:

    git init -b main
    git add .
    git commit -m "Build NetDev Jobs"

## Local preview and tests

Use Node.js 24 with npm. No npm packages are needed for the static preview with the bundled real snapshot. Run **node preview.js**, then open http://127.0.0.1:4173/ in Edge or Chrome. Stop with Ctrl+C. Opening index.html via file:// won't load JavaScript modules.

    npm ci --ignore-scripts
    npm test
    npm run update
    npm start

Tests cover UTC and first-seen boundaries, title inclusion and exclusion, negative sponsorship wording, HTML removal, URL checks and repeat imports. The updater needs internet. The actual hosted website has no runtime server. The local preview only binds to loopback.

## Check the four screens

- **Today** shows today's system and network opportunities, ordered with sponsorship first by default. Check Sponsorship only and verify every result carries the green label. Open Filters on narrow phones. Sorting can override this priority.
- **Today Remote** must only show the remote subset of Today. Check the locations and look for any eligibility restrictions in the description.
- **Dev Remote** must show remote development listings under 24 hours old. Country limits still apply. Try a company search, filters, clearing filters and sorting.
- **Old Jobs** has three overlapping views. System & Network includes its remote subset. A job moves here at exactly 24 hours and disappears at 30 days. The main count includes unique archived jobs across all groups. The results count reflects the selected subgroup and filters. Some feeds can legitimately be empty.
- Try the slash key for search, Tab and Enter to open a job, Escape to close it, Save, Mark applied, copy, share and pagination. Reload to check persistent state. The saved button shows all unexpired bookmarks. New today, Remote and Sponsorship count unique jobs in the last 24 hours across all feeds.
- After one online visit, use the browser's Install app command if offered. On iPhone use Safari → Share → Add to Home Screen. Reload offline to see cached results. Clear site data to remove local preferences, saved IDs and the offline cache.

## How it works

- companies.json lists public company boards. For Greenhouse use the board token in the employer's public board URL, for Lever use the site slug. Use the same source spelling and only add employers whose postings you may distribute. Default connectors target global API hosts. Remove any board at the employer's request. There is no blanket redistribution license implied by public API access.
- keywords.json holds title regex fragments. Use lowercase without outer word boundaries. Titles are normalized for spaces and punctuation. The importer uses company, title and location as the duplicate key. Explicit negative sponsorship language takes precedence over the Arbeitnow sponsored feed. A badge is an indication, never a guarantee. Verify eligibility and deadlines with the employer.
- jobs.js normalizes dates, locations, text and links. The updater converts HTML to plain text with html-to-text. The UI escapes source text, accepts only HTTP(S) URLs and never embeds third-party HTML or logos. Work type and country are best-effort. A city alone may lack a country. Unknown regions are not assumed worldwide. Salary fields are shown where supplied, with additional details in the description.
- update.js requests feeds independently with timeouts, reads up to five pages per Jobicy and Arbeitnow query, and keeps the previous snapshot if every feed fails. First-seen fallback timestamps are retained as opaque hashes for undated listings so repeated feeds cannot reset their age. Old records can remain visible until expiration or 30 days if a provider silently removes them. Links may close earlier. A fresh import does not guarantee complete market coverage.
- site/time.js handles exact UTC cutoffs. site/app.js recalculates even between hourly updates. site/sw.js caches the shell and last successful snapshot. Initial downloads require a connection.
- .github/workflows/jobs.yml tests, refreshes, saves jobs.json to the separate jobs-data branch and deploys only site/. This keeps automated commits off main. The bundled site/jobs.json on main is a starter snapshot. The live version is on jobs-data. Prior Git commits retain historical snapshots even after jobs leave the active file. Monitor GitHub quotas and repository size over time.

## Source and hosting rules

Use this site as a free noncommercial discovery project. Recheck permissions before monetizing, bulk redistribution or changing feeds.

- [Jobicy API and fair use](https://jobicy.com/jobs-rss-feed) requires attribution and original links. Its public feed has a three-hour publication delay and a seven-day window.
- [Remote OK feed terms](https://remoteok.com/api) require a followed source link and credit. The app uses the unchanged job URL with noopener, no nofollow, and no Remote OK logo.
- [Arbeitnow job board API](https://www.arbeitnow.com/blog/job-board-api) documents the visa_sponsorship=true query and separate commercial arrangements.
- [Greenhouse Job Board API](https://developers.greenhouse.io/job-board.html) and [Lever Postings API](https://github.com/lever/postings-api) expose public employer listings. Direct employer-hosted ATS applications open on their original sites.
- [GitHub Pages setup](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages), [Actions pricing](https://docs.github.com/en/billing/concepts/product-billing/github-actions), [Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) and [scheduled events](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule). Stay on a public repository and standard hosted runner. Free services have traffic and usage limits.
