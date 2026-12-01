# pages/

Page objects, used **only** where they remove real duplication.

| File | Status |
|------|--------|
| `LoginPage.ts` | Path + `goto()` only. Locators pending `login.php` source. |
| `RegisterPage.ts` | Path + `goto()` only. Locators pending `register.php` source. |

Login and registration are used by many tests, so they get page objects.
Other modules (moderation, dashboard, ...) will start as plain tests; a page
object is added later only if several tests repeat the same steps.

### Locator rules
1. Prefer accessible locators: `getByRole`, `getByLabel`, `getByPlaceholder`, `getByText`.
2. Otherwise use stable `id`, `name` or `data-testid` attributes **that exist in the PHP source**.
3. Never invent a selector. Copy it from the real HTML.
