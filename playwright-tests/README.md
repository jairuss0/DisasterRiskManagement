# Playwright Tests — Cloud-Based Disaster and Risk Detection System (South Caloocan)

Automated end-to-end and API tests written in **Playwright + TypeScript**.
This folder is **separate** from the PHP application. It never modifies the
application's files, and it never resets, seeds, migrates or imports the database.

> **Current status:** Phase 1 (framework) and Phase 2 (starter tests) are done.
> Only a few selector-free smoke tests are active. All other tests are
> **skipped with a reason** until the PHP source is reviewed. A skipped test
> has not been tested. It has **not passed**.

---

## 1. Prerequisites

| Tool | Version | Check with |
|------|---------|------------|
| Node.js | 18 or newer (LTS recommended) | `node -v` |
| npm | comes with Node.js | `npm -v` |
| PHP | 8.0+ | `php -v` |
| XAMPP (Apache + MySQL) **or** PHP built-in server | — | — |
| Visual Studio Code | any | — |
| (Optional) VS Code extension **"Playwright Test for VSCode"** by Microsoft | — | — |

The application and its database `disaster_risk_db` must already be set up and working.

## 2. Open the project in VS Code

1. Extract the ZIP anywhere, **outside** XAMPP's `htdocs` (it is not part of the PHP app).
2. VS Code → **File → Open Folder…** → select the `playwright-tests` folder.
3. Open a terminal: **Terminal → New Terminal**.
   The terminal must be **inside `playwright-tests/`**. Every command below runs from there.

## 3. Initialize the Node.js project

Not needed. `package.json` and `package-lock.json` are included.
(For reference only, a brand-new project would be started with `npm init playwright@latest`.)

## 4. Install dependencies

```bash
npm ci
```

`npm ci` installs the exact versions in `package-lock.json`.
If it fails, use `npm install` instead.

## 5. Install Playwright browsers

```bash
npx playwright install chromium
```

Optional, only if you enable all browsers later:

```bash
npx playwright install firefox webkit
```

On Linux you may also need `npx playwright install-deps`.

## 6. Configure `.env`

```bash
# Windows (PowerShell / CMD)
copy .env.example .env

# macOS / Linux / Git Bash
cp .env.example .env
```

Edit `.env`:

### BASE_URL

`BASE_URL` is the URL of the folder that contains `index.php`.

| How you run the app | BASE_URL |
|---------------------|----------|
| PHP built-in server (`php -S localhost:8000`) | `http://localhost:8000` |
| XAMPP, app in `C:\xampp\htdocs\MyFolder` | `http://localhost/MyFolder` |

Replace `MyFolder` with your **actual** folder name. A trailing slash is added automatically.

> **Rule for test writers:** always navigate with relative paths, with no leading slash:
> `page.goto('login.php')`, **not** `page.goto('/login.php')`.
> A leading slash would skip the XAMPP subfolder.

### Test accounts

Fill in only the roles you have test accounts for. A test that needs a missing
role is **skipped** with a message telling you which variable to set.

| Role | Variables |
|------|-----------|
| Resident | `TEST_RESIDENT_USERNAME`, `TEST_RESIDENT_PASSWORD` |
| DRRMO | `TEST_DRRMO_USERNAME`, `TEST_DRRMO_PASSWORD` |
| Admin | `TEST_ADMIN_USERNAME`, `TEST_ADMIN_PASSWORD` |

**Before using any privileged account:**

- The application's README mentions a default admin created by `install.php`
  and demo accounts from a seed script. **Do not assume they exist.** Check
  your local database yourself.
- If you use the default admin, **change its password first.**
- Prefer dedicated accounts made only for testing, ideally in a **separate test copy**
  of the database (for example `disaster_risk_db_test`), never production.
- Never put real people's accounts or data in `.env`.

### Safety switch

`ALLOW_DATA_CHANGES=false` (default) keeps every test that creates, changes or
deletes records **skipped**. Set it to `true` **only** when the app is connected
to a disposable test database.

## 7. Start the PHP application

This framework does **not** start the app. Start it yourself in a separate terminal.

**Option A — PHP built-in server** (run from the **PHP application folder**, not `playwright-tests`):

```bash
php -S localhost:8000
```

Keep that terminal open while tests run.

**Option B — XAMPP:** open the XAMPP Control Panel and start **Apache** and **MySQL**.

## 8. Confirm the application is reachable

Open `<BASE_URL>/index.php` in your browser, for example
`http://localhost:8000/index.php` or `http://localhost/MyFolder/index.php`.
The public map must load. Also check that `<BASE_URL>/login.php` opens.

## 9. Run all tests

```bash
npm test
```

Check that Playwright found the tests without running them:

```bash
npm run test:list
```

## 10. Run one module

| Module | Command |
|--------|---------|
| 1 Authentication | `npm run test:auth` |
| 2 Public risk map | `npm run test:map` |
| 3 Incident reporting | `npm run test:incident` |
| 4 Moderation | `npm run test:moderation` |
| 5 Data management | `npm run test:data` |
| 6 Dashboard | `npm run test:dashboard` |
| 7 Reports and export | `npm run test:reports` |
| 8 User management | `npm run test:users` |
| 9 Notifications | `npm run test:notifications` |
| 10 Audit log | `npm run test:audit` |
| 11 Hotspot detection | `npm run test:hotspots` |
| 12 Predictive forecast | `npm run test:forecast` |
| 13 Reported cases | `npm run test:cases` |
| Integration | `npm run test:integration` |
| API tests | `npm run test:api` |

## 11. Run a single test file or a single test

```bash
npx playwright test tests/01-auth/login.spec.ts
npx playwright test tests/01-auth/login.spec.ts:13          # the test at line 13
npx playwright test -g "login page loads"                    # tests whose name matches
```

## 12. Headed mode and UI mode

```bash
npm run test:headed      # visible Chromium window
npm run test:ui          # Playwright UI mode (pick, run and watch tests)
npx playwright test tests/01-auth --headed --debug   # step through with the inspector
```

Browser projects:

```bash
npm run test:chromium
npm run test:firefox     # requires ENABLE_ALL_BROWSERS=true in .env
npm run test:webkit      # requires ENABLE_ALL_BROWSERS=true in .env
```

## 13. View the HTML report

```bash
npm run report
```

Skipped tests show their reason in the report.

## 14. Where test artifacts are saved

| Folder | Contents |
|--------|----------|
| `playwright-report/` | HTML report |
| `test-results/` | Screenshots (on failure), videos (on failure), traces (on failure) |

Open a trace:

```bash
npx playwright show-trace test-results/<test-folder>/trace.zip
```

Both folders are git-ignored and recreated on every run.
**Screenshots, videos and traces may show whatever was on screen, including usernames.**
Do not share them publicly if they contain anything sensitive.

## 15. Troubleshooting

| Problem | Fix |
|---------|-----|
| `net::ERR_CONNECTION_REFUSED` / `ECONNREFUSED` | The app isn't running, or `BASE_URL` is wrong. Do step 7, then step 8. |
| 404 on every page | Wrong `BASE_URL`. For XAMPP it must include the folder name. Check spelling and capitalization. |
| Pages load from the wrong place (`http://localhost/login.php`) | A test used `goto('/login.php')`. Remove the leading slash. |
| `Executable doesn't exist ... chromium` | Run `npx playwright install chromium`. |
| `Cannot find module '@playwright/test'` or `dotenv` | Run `npm ci` (or `npm install`) inside `playwright-tests/`. |
| `.env` values are ignored | The file must be named exactly `.env` (not `.env.txt`) and sit in `playwright-tests/`. In Windows Explorer, enable "File name extensions" to check. |
| Many tests "skipped" | Expected. Either the module awaits source review, credentials are missing from `.env`, or `ALLOW_DATA_CHANGES` is `false`. The report shows each reason. |
| `npm` not recognized | Install Node.js LTS and restart VS Code. |
| Port 8000 already in use | Use another port (`php -S localhost:8080`) and update `BASE_URL`. |
| PHP warnings make a test fail | The `expectNoPhpErrors` check found PHP error text on the page. That is a real application issue to fix or report. |
| Firefox/WebKit project not found | Set `ENABLE_ALL_BROWSERS=true` in `.env` and install those browsers. |

---

## Project structure

```text
playwright-tests/
├── tests/                 # one folder per module + integration + api
├── pages/                 # page objects (login, register)
├── fixtures/              # shared fixtures (credentials, safety switch)
├── test-data/             # users / incidents test data (no real data)
├── helpers/               # auth, API and page helpers
├── .env.example           # copy to .env
├── playwright.config.ts
├── tsconfig.json
└── package.json
```

## Database and test-data safety

- No test connects to MySQL directly.
- Nothing runs `database/schema.sql`, seed scripts, migrations or `import_historical_cases.php`.
  Import historical data **manually** if needed.
- Data-changing tests are skipped unless `ALLOW_DATA_CHANGES=true`.
- Records created by tests start with `pwtest` and use `@example.test` emails.
  Cleanup may only touch the record the current test created.
- Invalid-login tests use non-existent usernames, so shared accounts can't be locked.

## Known security item to verify

The registration UI appears to offer both `resident` and `drrmo` roles, and
`api/auth.php` may accept `drrmo` from public registration. If so, anyone could
create an elevated account. Dedicated tests are prepared in
`tests/01-auth/register.spec.ts` and `tests/api/auth-api.spec.ts`. They will check
the **server's** behaviour, not just the form. This framework does not change any PHP file.
