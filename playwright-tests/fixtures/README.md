# fixtures/

`test-fixtures.ts` extends Playwright's `test` with shared setup.

```ts
import { test, expect } from '../../fixtures/test-fixtures';

test('example', async ({ page, credentialsFor, requireDataChanges }) => {
  const admin = credentialsFor('admin'); // skips the test if not in .env
  requireDataChanges();                  // skips unless ALLOW_DATA_CHANGES=true
});
```

| Fixture | What it does |
|---------|--------------|
| `credentialsFor(role)` | Returns `{ username, password }` for `resident`, `drrmo` or `admin` from `.env`. Skips the test with a clear reason if missing. |
| `requireDataChanges()` | Skips tests that create/change/delete records unless `ALLOW_DATA_CHANGES=true`. |

**Planned** (after the login code is reviewed): `residentPage`, `drrmoPage`,
`adminPage` fixtures that log in once via `helpers/auth.helper.ts`, so tests
don't repeat login steps. Guest tests simply use the default `page`.
