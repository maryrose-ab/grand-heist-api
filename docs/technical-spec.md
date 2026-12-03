# Technical specification: Grand Heist API

Version **1.0.0** · CS 313 Software Engineering 1 · Mary Rose A. Bellezo (`maryrose-ab`) · BSCS 3-2 · Group 8

## 1. Purpose and scope

Grand Heist is a timed tournament quiz for the SorSU Bulan Campus library. A host creates an ordered question set and opens a game. Players join using a six-digit code, submit answers against a shared server clock, and see scores on a leaderboard. An administrator manages account roles. The Library Game Hub reads ended-game results, including completion, scores, and podium ranks.

SE1 delivers the REST API, PostgreSQL schema, automated tests, Swagger documentation, and a Render deployment. SE2 will build the player, host, and admin screens around these endpoints. The database also defines equipment, rewards, inventory, status effects, and shop stock. Those tables are part of the design, but the current API does not expose the corresponding gameplay workflows.

## 2. Architecture

![Architecture of the Grand Heist API](diagrams/architecture.png)

The Node.js application uses Express, Sequelize, and PostgreSQL. `src/app.js` configures security headers, CORS, JSON parsing, static cover serving, the `/api/v1` router, and centralized error handling. `src/server.js` starts the listener. Public documentation, authentication routes, and Hub routes are mounted before account middleware; the Hub results route has its own key check.

For example, a request to `POST /api/v1/sessions/{code}/answers` passes through Bearer authentication, the route guard, and input validation. The controller passes the validated data and caller identity to the gameplay service. The service checks the game state, seat, current question, and choice, then records the answer and updates the score in one transaction. Repositories perform the database operations. The controller formats the response; the error middleware formats failures.

| Layer | Location | Responsibility | Boundary |
|---|---|---|---|
| Routes | `src/routes` | Bind HTTP methods and paths to middleware, validators, and controllers. | Do not calculate game scores or query PostgreSQL. |
| Validators | `src/validators` | Validate parameters, query options, and bodies before controllers use them. | Do not make authorization or game-state decisions. |
| Controllers | `src/controllers` | Read validated input, call services, and shape HTTP responses. | Do not implement gameplay rules or embed SQL. |
| Services | `src/services` | Apply ownership, timing, scoring, and lifecycle rules; coordinate transactions. | Do not work directly with Express requests or responses. |
| Repositories | `src/repositories` | Read and write rows through Sequelize or parameterized SQL. | Do not determine HTTP status or format HTTP responses. |
| Models | `src/models` | Map models and associations and define account field behavior. | Do not replace migrations as the source of database structure. |

## 3. Data

The migrated schema has **19 application tables**. The [data dictionary](data-dictionary.md) lists their columns, defaults, constraints, and purpose. The main gameplay chain is: account → player seat → session → question set → questions and choices. An answer links a seat to a question and a valid choice. Vault tiers are lookup data installed by migration. Equipment tables retain the game design without implying that shop and item actions are exposed.

![Entity-relationship diagram](diagrams/erd.png)

| Database rule | Application behavior |
|---|---|
| Unique account school ID and email | Duplicate registration returns `409 SCHOOL_ID_TAKEN` or `409 EMAIL_TAKEN`. |
| Unique join code and unique nickname per game | The mapped conflicts are `JOIN_CODE_TAKEN` and `NICKNAME_TAKEN` (409). |
| Unique session/account pair (`uq_one_seat`) | An existing account rejoins its original seat. The unique constraint also protects concurrent joins. |
| Unique player/question pair (`uq_one_answer_per_question`) | A repeat answer returns `409 ALREADY_ANSWERED`. |
| Foreign keys between sessions, question sets, questions, choices, seats, and answers | Invalid references are rejected. A question set already used by a session cannot be deleted; the referenced-set conflict maps to `409 QUESTION_SET_IN_USE`. |
| CHECK constraints on states, numeric ranges, and current-question position/timestamp | Invalid values are rejected by PostgreSQL even if they do not enter through an API validator. Unmapped database constraint errors use the generic conflict response. |

The Hub marks a seated player complete only if they answered every question in a nonempty set. It reports completed players in shared ranks when their scores tie. An ended session alone does not make a player complete.

## 4. Security

| Concern | Implementation |
|---|---|
| Passwords | Passwords are hashed with bcrypt. Account responses never include the password or hash, and the account model excludes the hash by default. Login uses the same invalid-credentials response for an unknown school ID and an incorrect password. |
| Authentication | Login issues a signed JWT. Protected requests use `Authorization: Bearer <token>`. The API verifies the token and reloads the account, so current database roles govern authorization. |
| Role and ownership | Registration always creates a PLAYER. Only ADMIN can manage roles. Question-bank routes require HOST and enforce ownership. Game controls also check authority over the session. |
| Input and errors | Validators check IDs, choices, and request fields. The cover endpoint accepts one PNG or JPEG up to 1 MiB and checks its signature. API errors use the `error.code` and `error.message` envelope. |
| Gameplay trust boundary | Clients send a choice ID. The server determines the active question, correctness, elapsed time, and points. The player-facing active-question response does not expose the correct answer. |
| Browser access | CORS uses the `CORS_ORIGINS` allowlist, and Helmet adds HTTP security headers. CORS does not authenticate API clients. |
| Library Game Hub | `GET /results` uses `X-Hub-Key`, independently of player JWTs. Secrets are set through the deployment environment, not stored in source. |

## 5. Quality

| Verification | Recorded Week 15 result |
|---|---|
| Jest unit and HTTP suites | 38 tests passed across 11 suites, with 93.18% line coverage. Unit tests use mocked repositories; Supertest uses a separate test database. |
| Local Postman collection | 119 requests, 241 assertions, 0 failures, including a complete two-player game. |
| CS 313 Week 15 checker | 51 checks passed, 0 failed, including OpenAPI and live deployment. |
| Live Render Postman run | 20 assertions passed, 0 failed. Hub results confirmed both test players completed the live game. |

These are recorded Week 15 results, not a claim that the Week 16 portfolio has already passed Check O. The [generated API reference](api-reference.md) lists the 29 documented operations.

## 6. Deployment

- **Live API:** [Grand Heist health](https://grand-heist-maryrose-ab.onrender.com/api/v1/health) checks the API and database. The API base is `https://grand-heist-maryrose-ab.onrender.com/api/v1`.
- **Interactive documentation:** [Swagger UI](https://grand-heist-maryrose-ab.onrender.com/api/v1/docs/).
- **Infrastructure:** The `render.yaml` Blueprint defines a Node web service and PostgreSQL database in Singapore. It builds with `npm ci` and starts with `npm run start:render`. Startup applies migrations, creates the configured first admin if needed, and starts the server. Demo accounts and games are not seeded.
- **Configuration:** The Render database supplies `DATABASE_URL`, and Render generates `JWT_SECRET`. The service receives `PORT` from Render. The Hub key, allowed origins, and initial admin credentials are configured privately.
- **Hosting limits:** Render's free web service can sleep after 15 minutes of inactivity and may take about a minute to wake. Local uploads may be lost on restart, redeploy, or sleep. Free PostgreSQL expires 30 days after creation; use the Render dashboard for this database's exact expiration date. See [Render's free-tier documentation](https://render.com/docs/free).

## 7. Decisions and their reasons

| Decision | Reason | Trade-off accepted |
|---|---|---|
| Separate persistent accounts from per-game seats. | A player can join many games and rejoin a game without losing their score. | Each gameplay request must resolve both the account and the seat. |
| Fetch the current role from the database on authenticated requests. | Admin role changes should apply without waiting for a JWT to expire. | Each authenticated request adds an account lookup. |
| Store ordered questions and use a single server clock per active question. | All players answer the same question against the same time reference, regardless of device clock. | Network delays can affect received timestamps; the client countdown is advisory. |
| Record the answer and update the score within one transaction. | A partial write must not leave a scored answer missing or update the score twice. | Transactions and database locks add coordination overhead. |
| Require complete answer coverage for Hub completion. | A player who joined but skipped questions should not receive a completion rank. | Hub reporting must count each seat's answered questions against the set. |
| Install vault tiers with a migration and keep demos in seeders. | A clean deployment can accept joins immediately without demo credentials or games. | Default lookup definitions are changed through controlled migrations rather than by editing demo seed data. |
| Generate the API reference from OpenAPI; reuse the same spec in Swagger. | Developers and testers should read the same route contract. | Spec changes need to be maintained alongside API changes; the generated reference must be refreshed. |

