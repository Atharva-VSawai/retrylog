# Retrylog

[![Verify Retrylog](https://github.com/Atharva-VSawai/retrylog/actions/workflows/verify.yml/badge.svg)](https://github.com/Atharva-VSawai/retrylog/actions/workflows/verify.yml)

A CI job can finish green even when a test failed on its first attempt. Retrylog is a small local MERN app for keeping track of those second chances. Log a result, see which tests keep needing retries, and keep the investigation next to the evidence.

![Test monitor with eight example tests](docs/monitor.png)

[Review a test](docs/review.png) · [Mobile layout](docs/mobile.png)

## Try it locally

Use Node.js 22.18+ (22.x), npm and a running MongoDB 7 instance. From a terminal in the cloned repository, run the following.

```sh
npm ci
npm run build
npm run seed
npm start
```

Open **http://127.0.0.1:4178**. Express serves both the compiled React app and the API. Rebuild after changing the client. Restart Node after server edits.

The default MongoDB URI is `mongodb://127.0.0.1:27017/retrylog`. To change it or the port, copy `.env.example` to `.env` before seeding. Keep that file private. If startup reports a server selection error, check the database process and URI. Seeding is optional and skips existing suite/name pairs.

## A one-minute walkthrough

1. Open **Applies coupon before payment**. Five of the twelve seeded runs needed a retry. The dashboard rounds that to 42%.
2. Assign an owner, add a note, mark it **Resolved** and save. Refresh to check that the decision persists.
3. Reopen the row and choose **Log run**. Enter `3853`, select **Passed on retry** and save. The test returns to **Investigating**. A clean pass would leave it resolved.
4. Try logging the same ID again. A conflict prevents double counting. Search by owner or switch to **Run history** to inspect individual results.
5. Use **Add test** for a new suite and test name. Each result describes one CI run, regardless of how many attempts it took.

Retry rate is passes after retry divided by all recorded runs. Failed runs are counted separately. The top summary covers the entire workspace. Filters affect the list. The coloured strip shows the last 12 runs from oldest to newest, while the rate uses the full history.

## How it works

React and Vite render the monitor and editor in `client/`. Express routes in `server/app.js` validate requests. Mongoose stores each test and its runs in one MongoDB document. This lets a new run and a status change succeed or fail together. The unique key is a trimmed, case-insensitive suite/name pair. Run IDs are case-sensitive strings unique within a test.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | /api/checks | List tests with runs and current version |
| POST | /api/checks | Create a test with suite, name, id and outcome |
| POST | /api/checks/:id/runs | Append id and outcome with version |
| PATCH | /api/checks/:id | Update status, owner or note with version |

Outcomes are `passed`, `retried` and `failed`. Send the current numeric `__v` as `version` on edits. A stale client gets HTTP 409. Mongoose optimistic concurrency also catches the race where two requests read the same version before either saves. Refresh and review before retrying. Invalid fields return 400, missing tests 404, and duplicate names or run IDs 409.

## Verification

Run these against a local development MongoDB instance. Each integration suite creates and removes its own randomly named test database. The browser test uses installed Google Chrome and the compiled client.

```sh
npm test
npm run build
npm run test:ui
```

The API suite checks malformed input, uniqueness, partial edits, stale versions, simultaneous writes, reopening and repeated seeding. The Chrome test exercises assignment, refresh, duplicate recovery, reopening and mobile creation. GitHub Actions runs both suites with MongoDB 7. The badge above links to the latest result.

For a UI-only check, run `node tests/preview.js` after building. It renders the compiled client in Chrome with intercepted sample data, checks search, rounding and history, and regenerates the screenshots. This check does not exercise MongoDB.

## Development with Code0

I used the Code0 VS Code extension for three reviews, alongside Codex for implementation and testing.

| Question for Code0 | Independent check and outcome |
| --- | --- |
| Could two runs overwrite each other? | Code0 distinguished a stale request from two reads of the same version. The API test pauses both saves until both requests arrive, then checks for one 201, one 409 and the winning ID in MongoDB. |
| What should count as a retry? | Code0 suggested dividing recovered runs by all runs. Counting the coupon fixture gave 5 of 12. The browser check verifies 42%. I kept failures separate and made a retry after resolution reopen the investigation. |
| Which valid-looking requests fail? | Code0 spotted that omitting the owner broke status-only edits. I traced this to the string validator, changed PATCH to retain omitted values, and added tests for preserved ownership and invalid numeric IDs. |

## Boundaries

This is a single-user tool with manual logging and no authentication. Keep it on localhost. Owners are labels. Results are append-only and capped at 500 per test. The list loads all records, so a larger deployment would need pagination, access controls and CI ingestion. A retry suggests a problem worth investigating but cannot identify its cause.
