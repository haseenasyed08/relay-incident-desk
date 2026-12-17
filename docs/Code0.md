# Code0 review worksheet

These exercises are pending. Only describe activities actually performed. Open the project in VS Code with [Code0](https://marketplace.visualstudio.com/items?itemName=frigga.code0) installed and signed in. Keep credentials and real incident data outside the workspace. Use the following prompts in Code0, inspect its answers against the files and run the checks yourself.

| Task | Prompt | Independent check |
| --- | --- | --- |
| Trace a report | Trace New incident from the React form to MongoDB. Which fields can a client control? | In DevTools inspect POST, then reload and compare the first event with the request and response. |
| Check conflict handling | Explain how two updates with the same version interact. Identify the atomic write and the stale edit response. | Open the same incident in two tabs. Save different notes. Check for one 200 and one 409, then refresh and inspect history. |
| Extend validation tests | Propose a test for exactly 600 and 601 characters in a note. Check that rejection leaves the version unchanged. | Review and add the test. Run npm test and inspect both responses and stored version. |
| Review mobile usability | Inspect the dialog and row layout for long unbroken titles at 375 px. Suggest a minimal improvement if needed. | Create a 100-character title and check scrolling, keyboard focus and whether Save is reachable. Run npm run test:browser. |

For each completed activity, write a short README entry naming the file, what Code0 suggested, what you accepted or rejected and why, the check you ran and the observed outcome. Include three to five real entries. Remove unused prompts from the submission.

## Explain the implementation

- Why use an embedded history? An incident and its history change together in one atomic write. Long histories eventually increase response size.
- Why check versions? Matching by ID alone allows an old tab to overwrite a new owner. Matching the version as well makes the second edit fail safely.
- Why validate again on the server? A caller can bypass HTML form constraints. The API validates types and lengths and constructs fields explicitly.
- Why use a temporary database for tests? It runs the real driver and database operations without changing persistent records.
