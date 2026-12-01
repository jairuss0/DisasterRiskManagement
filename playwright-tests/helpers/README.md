# helpers/

Plain functions shared by tests. Kept small on purpose.

| File | Purpose | Status |
|------|---------|--------|
| `auth.helper.ts` | `loginAs(page, role, credentials)` and `logout(page)` through the real UI. | **Placeholder.** Throws until `login.php`, `api/auth.php` and the logout code are reviewed. No login bypass will be added. |
| `api.helper.ts` | Known API file paths, `expectJson()` and `expectNotSuccessful()`. | Ready. Methods, parameters and response shapes are added per test after source review. |
| `page.helper.ts` | `openPage()` (relative-path navigation + status check) and `expectNoPhpErrors()`. | Ready. Uses no application selectors. |

Always use **relative paths without a leading slash** (`'login.php'`, not
`'/login.php'`) so tests work with both the PHP built-in server and an
XAMPP subfolder.
