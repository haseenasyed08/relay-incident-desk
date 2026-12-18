# Relay · Incident desk

During a service outage, the current owner and the last recovery step can get buried in chat. Relay gives a small engineering team a searchable record of the impact, the person responsible and each recovery step.

![Incident desk showing seven synthetic incidents](docs/desk.png)

## Run a two-minute demo

Install Node.js 24 with npm. Clone this repository and open a terminal in the folder containing `package.json`.

```sh
npm ci
npm run demo
```

Open http://127.0.0.1:3000 when the server reports it is listening. The first run downloads a MongoDB 7.0.24 binary and requires internet access. The demo uses a temporary database with seven fictional incidents. Ctrl+C stops it. Restarting resets the data.

1. Choose **New incident**. Enter “Checkout timeouts”, Payments, Alex, Critical and “Requests time out after 5 seconds.”
2. Open the new row, assign Sam, select Monitoring and record “Rolled back release 42.” Save.
3. Find Sam through search and select the Monitoring card. Filter by Critical. Open the row, choose Resolved and add a verification note.
4. Reload the page. Open the incident to see the original report and both handoffs. Reopen it by choosing Investigating if the error returns.

![Incident details and update form](docs/history.png)

### Try a conflicting update in two tabs

Open the same fresh **Checkout timeouts** report in two tabs before either tab saves an update.

1. In the first tab, change the owner from Alex to Sam, set **Monitoring** and save “Rolled back release 42.”
2. In the second tab, select **Resolved** and save “Checkout succeeded on retry.” The server returns HTTP 409. The dialog stays open with the unsaved note available to copy.
3. Copy the note, close the dialog and refresh. Confirm that Sam is still the owner and that the history contains exactly two entries. Review the newer update before deciding whether to retry.
4. To finish the demo, reopen the incident, confirm recovery and save the resolution again. Reload, search for Sam and filter by **Resolved** and **Critical**. The incident now has three entries. The rejected save added none.

## Keep records across restarts

Start MongoDB locally or create a dedicated MongoDB Atlas database. The default is mongodb://127.0.0.1:27017/relay. For another connection, copy .env.example to .env and set MONGODB_URI including a database name. Keep credentials out of Git. The database user needs read, write and index creation permissions.

```sh
npm ci
npm run seed
npm run build
npm start
```

Seeding is optional and skips collections that already contain records. Visit http://127.0.0.1:3000. For development, run **npm run api** and **npm run dev** in separate terminals. Open the Vite URL. Vite proxies /api to Express.

If the server fails to start, check port 3000, the MongoDB service and the connection string. On systems where downloading a temporary MongoDB binary fails, set MONGOMS_SYSTEM_BINARY to an installed mongod executable for tests and demo, or use the persistent setup.

## Architecture and decisions

React 19 renders the dashboard and native dialog. Vite builds static files. Express 5 on Node.js serves those files and a same-origin JSON API. The MongoDB Node driver stores one document per incident. Lucide supplies icons. No external UI service is required.

| Route | Input | Result |
| --- | --- | --- |
| GET /api/incidents | None | 200, newest activity first |
| POST /api/incidents | title, service, owner, severity, note | 201, Investigating with version 0 |
| PATCH /api/incidents/:id | owner, status, note, version | 200, updated record with history |

- **server/domain.js** trims and validates text. Title takes 4–100 characters, service and owner 1–40, notes 1–600. Severity is Critical, Major or Minor. The server sets dates and the initial status.
- **server/app.js** restricts writes to known fields. Each update matches the ID and current version, changes the owner and status, appends an event and increments the version in one MongoDB operation. If two tabs save the same version, one succeeds. The other receives 409 and retains the unsaved note for copying. Close and refresh before retrying.
- **src/api.js** handles JSON and HTTP failures. **src/main.jsx** manages the filters, form and history. Counts reflect the whole desk. Search and severity narrow the selected status. A successful save clears filters so the changed row is visible.
- Errors use a JSON error field. Common codes are 400 for bad input, 404 for missing records, 409 for conflicting edits, 413 for bodies over 12 KB and 415 for unsupported content types.

## Tests and debugging

```sh
npm test
npx playwright install chromium
npm run test:browser
```

Both suites use isolated MongoDB processes. The **10 API integration tests** cover the incident lifecycle, invalid fields and IDs, concurrent writes, malformed or oversized requests, note length limits, rejected writes, version validation and stale updates. The browser suite builds the application, opens a seeded record at desktop width, checks for overflow at 375 px, creates and resolves an incident, reloads and checks the filtered history. Set CHROMIUM_PATH to use an existing compatible browser executable. Set CAPTURE=1 to regenerate the screenshots with the browser suite.

The GitHub Actions workflow runs the build and API tests on pushes and pull requests. The browser suite runs separately.

## Scope and limitations

Relay binds to loopback for local evaluation. There is no authentication, authorization or verified user identity. Owner names are free text. Keep the service private. Refresh manually for another user's updates. The list loads complete histories, suitable for a small dataset. A larger installation would need pagination and separate history retrieval. Reports stay in the record after resolution. There is no delete action.

## AI development experience

[Code0](https://marketplace.visualstudio.com/items?itemName=frigga.code0) ran in VS Code with OpenRouter. OpenAI Codex also assisted with implementation, test design, debugging and documentation.

| Activity | Code0 assistance | Independent check and outcome |
| --- | --- | --- |
| Incident creation | Traced the React form through Express to MongoDB. | The lifecycle test confirmed that a report submitted as Resolved starts as Investigating and preserves the original owner in its history. |
| Concurrent edits | Reviewed version matching and suggested extra checks. | The existing tests already covered missing IDs. Competing saves returned one 200 and one 409, so the atomic update was retained. |
| API tests | Drafted five tests for note length, rejected writes and version conflicts. | Corrected database ID types and HTTP status assertions. All 10 tests passed locally. |
| Windows startup | Helped apply a platform check for the Unix socket option. | The demo started and the Chromium workflow passed, including a 375 px layout check and a reload after resolution. |

[Development notes, corrections and verification details](docs/Code0.md)
