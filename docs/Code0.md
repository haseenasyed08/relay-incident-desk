# Code0 development notes

The project used [Code0 by Frigga Labs](https://marketplace.visualstudio.com/items?itemName=frigga.code0) in VS Code with OpenRouter. The first two activities were read-only reviews. The last two involved test and startup changes. OpenAI Codex also helped with implementation, checking suggestions, correcting tests and writing documentation.

## 1. Trace a new incident

Code0 traced the React form in [src/main.jsx](../src/main.jsx) through [src/api.js](../src/api.js) to the POST handler in [server/app.js](../server/app.js). One question was whether a caller could create an incident already marked as resolved.

The lifecycle test submits a report with status Resolved. It checks for HTTP 201, an initial status of Investigating and the original owner in the first history entry. The server constructs that initial state in [server/domain.js](../server/domain.js). The Chromium test also confirmed that a recovery note remained visible after reloading.

## 2. Check competing updates

Code0 explained how the PATCH handler matches both the incident ID and its version. It suggested a separate existence check and reported that a valid but missing ID lacked coverage. The handler already checks existence after a failed match, and the API suite already checks a missing ID. An extra read before every write was unnecessary.

The concurrent-write test checks for one HTTP 200 and one HTTP 409. A separate sequential test confirms that a second save using the old version leaves the first owner's update in place. A user who receives a conflict can copy the unsaved note and refresh before retrying.

## 3. Extend integration coverage

Code0 drafted five tests in [tests/api.test.js](../tests/api.test.js). They cover acceptance at 600 characters, rejection at 601, unchanged history after rejection, missing or string versions, and stale updates.

Once MongoDB started, eight tests passed and two failed. Direct queries needed a MongoDB ObjectId for the string ID returned by the API. The test helper returns a pair, so the status assertions needed to extract the first element. Correcting these assumptions brought the local result to **10 passed, 0 failed** without changing the API.

## 4. Debug Windows startup

The demo built successfully on Windows, but MongoDB exited with code 2 before tests could run. Code0 helped apply a platform check to [server/demo.js](../server/demo.js), [tests/api.test.js](../tests/api.test.js) and [tests/browser.cjs](../tests/browser.cjs). Windows now omits the Unix socket option. Other platforms retain it.

The Code0 session ended before all test corrections were complete. Separate terminal runs verified the API suite, production build and Chromium workflow. The demo also started locally. The browser test checked horizontal overflow at 375 px, created and resolved an incident, then reloaded and located its recovery note through the filters.

[Implementation and tests](https://github.com/haseenasyed08/relay-incident-desk/commit/ed39359) · [GitHub Actions build and API checks](https://github.com/haseenasyed08/relay-incident-desk/actions/runs/50135670690)
