# SE2 handoff: building the Grand Heist frontend

This handoff describes the SE1 API as implemented. Screens below are proposed for SE2, not shipped frontend features.

## Connection

| Item | Value |
|---|---|
| Production API base | `https://grand-heist-maryrose-ab.onrender.com/api/v1` |
| Local API base | `http://localhost:3001/api/v1` |
| Contract | Hub Contract v1.3 for Hub integration; [live Swagger UI](https://grand-heist-maryrose-ab.onrender.com/api/v1/docs/), [OpenAPI source](../src/docs/openapi.yaml), and [generated API reference](api-reference.md). |
| Sign-in | `POST /auth/login` returns a Bearer token. Send `Authorization: Bearer <token>` on protected requests, then use `GET /auth/me` to load current role and identity. |
| Token storage and expiration | Prefer in-memory storage for the initial client. On `401 INVALID_TOKEN` or `AUTH_REQUIRED` from a protected route, clear auth state and offer login again. Show `INVALID_CREDENTIALS` as a login error. Do not log tokens or embed them in URLs. The API has no refresh-token endpoint. |
| Browser CORS | Add the frontend's exact origin to `CORS_ORIGINS`, such as `http://localhost:5173`. For a deployed client, use its HTTPS scheme and hostname (and port if nondefault), with no path or trailing slash. Multiple allowed origins are comma-separated. |
| First request | Start with `GET /health`. A sleeping free Render service can take time to wake. Show a startup state and allow a retry rather than assuming the first slow response is an outage. |
| Hub access | `X-Hub-Key` is a server-to-server secret. Any browser-facing Hub view should go through a trusted backend that holds the secret. |

## Screens and the endpoints they use

| Screen | Endpoints | What the UI should do |
|---|---|---|
| Registration | `POST /auth/register` | Display field errors and duplicate-account conflicts. Do not offer an initial role selector. |
| Sign-in and profile | `POST /auth/login`, `GET /auth/me` | Store the token for the current app session; load the account and choose the appropriate role screen. |
| Host question-set browser | `GET /question-sets`, `POST /question-sets`, `GET /question-sets/{id}`, `PATCH /question-sets/{id}`, `DELETE /question-sets/{id}` | Pass paging and sort options to the server; use the set's response `id`. Handle in-use conflicts without discarding edits silently. |
| Host question editor and cover | `GET /question-sets/{id}/questions`, `POST /question-sets/{id}/questions`, `PATCH /question-sets/{id}/questions/{questionId}`, `DELETE /question-sets/{id}/questions/{questionId}`, `PUT /question-sets/{id}/cover` | Validate choice counts, keep one correct choice, and send a multipart file for the cover. Resolve `cover_url` from the web service origin because it starts with `/uploads/`, not `/api/v1`. Use a fallback for missing images. |
| Host lobby and controls | `POST /sessions`, `GET /sessions/{code}`, `GET /sessions/{code}/players`, `PATCH /sessions/{code}` | Display the join code and lobby list. Send exactly one of `status` or `current_position` per update; advance one question at a time. |
| Player lobby | `POST /sessions/{code}/players`, `GET /sessions/{code}` | Treat both a new seat and a successful rejoin as lobby entry. Poll the session until play starts. |
| Player question and answer | `GET /sessions/{code}/question`, `POST /sessions/{code}/answers` | Draw a countdown from the server timestamp and time limit. Submit `question_id` and `choice_id` only. Disable duplicate submits in the UI without relying on that alone. Refresh on `NOT_CURRENT_QUESTION`. |
| Leaderboard and game summary | `GET /sessions/{code}/leaderboard`, `GET /sessions/{code}` | Show the server's ranks and game state. Do not calculate prizes or Hub completion from scores alone. |
| Admin role management | `GET /users`, `PATCH /users/{id}/role` | Show current roles and use the numeric ID from the account response. Display role-management errors without exposing credentials. |
| Library Game Hub integration | `GET /game-info`, `GET /results` | Fetch results from a trusted server with the Hub key. Use `since` for incremental reads and preserve shared ranks. |

## Known limits

- The API is request/response only. It does not push lobby, question, or leaderboard events. Start with modest polling, stop it when the screen is no longer active, and back off on network errors.
- The displayed countdown is advisory. The API evaluates elapsed answer time from the session's server timestamp. A retry after a network interruption can produce `ALREADY_ANSWERED` if the first submission reached the server.
- A game accepts at most 50 seats. It cannot be reopened after ending. Host controls should reflect the lifecycle rather than sending commands that conflict with the current state.
- The free Render service may sleep, and its local cover files are not durable. Keep a fallback image. Confirm the database expiration date in the dashboard before a demo.
- Shop, equipment, inventory, rewards, and status-effect data exist in the schema; the corresponding client-facing workflows are not implemented. Do not ship screens that assume those endpoints exist.
- Hub completion means all questions in a nonempty set were answered. It is separate from points, player status labels, and the leaderboard's ordering.

## Prioritized SE2 backlog

| Priority | Deliverable | Acceptance check |
|---|---|---|
| P0 | Central API client, sign-in, role navigation, and protected views | A valid user reaches the correct screen, an expired token returns the user to sign-in, and errors use the API's code and message. |
| P0 | Player lobby, rejoin, timed question view, answer submission, and leaderboard | Two players can join the same game, answer every question, recover from a refresh, and see the final rankings. |
| P0 | Host set management and game controls | A host can author a valid set, open the lobby, advance in order, and end the game. The UI handles another host's forbidden resource. |
| P1 | Admin role screen and accessible loading, empty, and failure states | The admin can promote a test account; all main actions are keyboard-accessible and have visible feedback. |
| P1 | Production integration smoke test and durable cover handling | Run a complete two-player game against the deployed API, verify results through the Hub backend, and select persistent cover storage or keep a reliable fallback. |
| P2 | Evaluate real-time updates and remaining game mechanics | Decide whether polling needs replacement and design any new endpoints before exposing shop, inventory, reward, or effect controls. |

