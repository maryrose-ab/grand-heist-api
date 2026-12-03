# Grand Heist API

Backend API for Grand Heist a tournament game for the SorSU Bulan Campus library.
CS 313 Software Engineering 1, A.Y. 2026-2027.

- Developer: Mary Rose A. Bellezo maryrose-ab, BSCS 3-2
- Group and game concept: Group 8 

This is my own build of my group's game concept. Every commit in this repository was made by me, with Git, on my own computer or in my own Codespace.

Live API: https://grand-heist-maryrose-ab.onrender.com/api/v1

[![Deployment: Render](https://img.shields.io/badge/deployment-Render-46E3B7)](https://grand-heist-maryrose-ab.onrender.com/api/v1/health)

[Live Swagger UI](https://grand-heist-maryrose-ab.onrender.com/api/v1/docs/)

    

## Tech stack

| Layer | Tool |
|---|---|
| Runtime | Node.js 22 LTS or newer |
| Web framework | Express 5 |
| Database | PostgreSQL 16 or newer |
| ORM and migrations | Sequelize 6 with sequelize-cli |

## Setup

```
git clone https://github.com/maryrose-ab/grand-heist-api.git
cd grand-heist-api
npm install
```

Copy `.env.example` to `.env`, then put your own PostgreSQL password in `DB_PASSWORD`.

```
npm run db:create     (first time only)
npm run db:migrate
npm run db:seed
npm run db:check
npm run dev
```

## Environment variables

| Key | Example | Purpose |
|---|---|---|
| NODE_ENV | development | Which config block to use |
| PORT | 3001 | Port the API listens on (the library assigns the final port at deployment) |
| DB_HOST | 127.0.0.1 | PostgreSQL host |
| DB_PORT | 5432 | PostgreSQL port |
| DB_NAME | your_game_slug | Database name: your game slug, with underscores |
| DB_USER | postgres | Database user |
| DB_PASSWORD | (your own) | Database password. Never commit this. |
| HUB_API_KEY | dev-hub-key | Key the Library Game Hub sends to read results. The library gives the real one at deployment. |

| JWT_SECRET | replace with a random 64-character hex string | Local JWT signing secret |
| JWT_EXPIRES_IN | 1h | Login token lifetime |
| CORS_ORIGINS | http://localhost:5173 | Comma-separated allowed origins for Week 14 server setup |

## Accounts (Week 12)

Use the `/api/v1` prefix for these routes.

| Method | Path | Access and behavior |
|---|---|---|
| POST | /auth/register | Public. Send `school_id` (YYYY-NNNN), `full_name`, `email`, and `password`. Returns 201 and a PLAYER account. |
| POST | /auth/login | Public. Send `school_id` and `password`. Returns 200 with a Bearer token, lifetime, and account. Incorrect credentials return 401 `INVALID_CREDENTIALS`. |
| GET | /auth/me | Any authenticated account. Returns 200 with its current profile. |
| GET | /users | ADMIN only. Returns 200 with an account list. |
| PATCH | /users/:id/role | ADMIN only. Send `{ "role": "HOST" }` or another valid role. An admin changing their own role gets 409 `SELF_ROLE_CHANGE`. |

Passwords use 8–72 characters, at least one letter and one digit, and at most 72 UTF-8 bytes. The API generates a unique username for new accounts. PostgreSQL stores lowercase roles for compatibility with older seeders. API responses and JWTs use `PLAYER`, `HOST`, or `ADMIN`, and authorization reads the account's current role from the database.

### Demo accounts

For local seeded data and GitHub Actions only, use the public fixture password `Grand-Heist-Demo-2026`.

| Role | School IDs |
|---|---|
| HOST | `2099-0001`, `2099-0007` |
| PLAYER | `2099-0002` through `2099-0006` |
| ADMIN | `2099-0008` |

## Endpoints (Hub Contract v1.3)

Base URL: `http://localhost:3001/api/v1`

| Method | Path | Purpose | Success |
|---|---|---|---|
| GET | /health | Is the API up and can it reach the database? | 200 (503 when the database is down) |
| GET | /game-info | Slug, name, group, developer, description, player limits, version | 200 |
| GET | /results | Finished games, every player, and the top 3. Needs the `X-Hub-Key` header. Optional `?since=` | 200 (401 without the key) |

## What "completed" means in my game

A player is completed when they have answered every question
in the game's question set. A game appears in /results once its status is `ended`
and at least one player joined it.

## Tables

In the order of the migrations:

| Table | Holds |
|---|---|
| users | Accounts. Hosts and players share it; `role` tells them apart |
| vault_tiers | Vault tiers |
| question_sets | A host's question set (title) |
| questions | Questions in a set |
| question_choices | Answer choices of a question |
| sessions | Games, with a six-digit join code and a status |
| players | One seat per account per game (UNIQUE `uq_one_seat`) |
| answers | Answers given by players |
| reward_offers | Reward offers |
| equipment | Equipment items |
| reward_offer_options | Options inside a reward offer |
| beneficial_items | Equipment subtype |
| defense_items | Equipment subtype |
| buff_items | Equipment subtype |
| sabotage_items | Equipment subtype |
| special_items | Equipment subtype |
| inventory_items | Items a player holds |
| status_effects | Effects active on a player |
| shop_listings | Items for sale |

## Database scripts

| Command | What it does |
|---|---|
| npm run db:migrate | Runs migrations that have not run yet |
| npm run db:migrate:status | Lists every migration as up or down |
| npm run db:seed | Loads the seed data |
| npm run db:check | Counts the rows in every table |
| npm run db:reset | Empties the database, rebuilds every table and reloads the seed data |
| npm run check | Runs the same automatic check that GitHub runs after every push |

## Sessions

| Method | URL | Who may call | Success | Can fail with |
|---|---|---|---|---|
| POST | /api/v1/sessions | host (owner of the set) | 201 | 400, 401, 403, 404 |
| GET | /api/v1/sessions/{code} | anyone | 200 | 400, 404 |
| PATCH | /api/v1/sessions/{code} | host (owner of the set) or admin | 200 | 400, 401, 403, 404, 409 |

Status flow: waiting -> playing -> ended. An ended game cannot change
(409 `SESSION_ENDED`). Any other step not in the flow is refused with
409 `INVALID_STATUS_CHANGE`. The server makes the six-digit join code.
Protected requests use `Authorization: Bearer <token>`.

## Players

| Method | URL | Who may call | Success | Can fail with |
|---|---|---|---|---|
| POST | /api/v1/sessions/{code}/players | any known account | 201 new seat / 200 rejoin | 400, 401, 404, 409 |
| GET | /api/v1/sessions/{code}/players | anyone | 200 | 400, 404 |

Joining checks, in order: known account, nickname well formed, session exists,
rejoin (same seat, same score, 200), one running game at a time (409 `ALREADY_IN_GAME`),
waiting only (409 `SESSION_NOT_JOINABLE` or `SESSION_ENDED`), room left
(fixed limit of 50, 409 `SESSION_FULL`), nickname free (database constraint,
409 `NICKNAME_TAKEN`).

The full-game rule is in the code, but no Postman request covers it: the limit of 50
would need 50 accounts, and the seed data has 7.

## Gameplay

| Method | URL | Who may call | Success |
|---|---|---|---|
| GET | /api/v1/sessions/{code}/question | Seated player, owning host, or admin | 200 with the current question, choices, and timer |
| POST | /api/v1/sessions/{code}/answers | Seated player | 201 with the answer ID, question ID, points awarded, and new total score |
| GET | /api/v1/sessions/{code}/leaderboard | Anyone | 200 with `code` and `leaderboard` |

Create the session after adding questions to the set. Start with `PATCH {"status":"playing"}`. The server sets `current_position` to 1 and records `question_started_at`. Advance by sending `PATCH {"current_position":2}`, then the next consecutive position. Each advancement resets the clock. A skip returns `409 NOT_NEXT_QUESTION`; advancing from the last position returns `409 NO_MORE_QUESTIONS`. End with `PATCH {"status":"ended"}`. A session with no questions cannot start.

The current question contains `question_id`, `position`, the text and type, `question_started_at`, `time_limit_sec`, and choices. Each choice has `choice_id` and `choice_text`. The ID is the zero-based choice index within that question.

Send only `question_id` and `choice_id` to the answer endpoint. The API checks that the session is playing, that the caller has a seat, that the question is current, and that the choice belongs to it. A duplicate answer returns `409 ALREADY_ANSWERED`. The answer and score update are committed together.

### Scoring

A correct answer earns `round(1000 × (1 − elapsedMs / (2 × timeLimitMs)))` if it arrives within the time limit, including the deadline. Wrong or late answers earn zero points. For a 20-second question, a correct answer after 10 seconds earns 750 points. The server measures elapsed time from the start of the current question to receipt of the answer.

The leaderboard includes all seated players in descending score order. Ties share a rank and the subsequent rank skips the tied places, for example 1, 2, 2, 4. `limit` defaults to 10 and accepts 1 to 50. For Hub results, completion means the player answered every question, even if a recorded answer earned zero.

When migrating an existing playing session with questions, the game starts its shared clock at question 1. Finished game history retains its existing scores and answers.

## Question sets

Every endpoint is for hosts. A host sees and changes only their own sets.
The owner is always the caller; a client cannot choose it.

| Method | URL | Who may call | Success | Can fail with |
|---|---|---|---|---|
| GET | /api/v1/question-sets | host | 200, `{ data, meta }` | 400, 401, 403 |
| POST | /api/v1/question-sets | host | 201 | 400, 401, 403 |
| GET | /api/v1/question-sets/{id} | host (owner) | 200 | 400, 401, 403, 404 |
| PATCH | /api/v1/question-sets/{id} | host (owner) | 200 | 400, 401, 403, 404, 409 |
| DELETE | /api/v1/question-sets/{id} | host (owner) | 204 | 400, 401, 403, 404, 409 |

| GET | /api/v1/question-sets/{id}/questions | host (owner) | 200, `{ data, meta }` | 400, 401, 403, 404 |
| POST | /api/v1/question-sets/{id}/questions | host (owner) | 201 | 400, 401, 403, 404, 409 |
| PATCH | /api/v1/question-sets/{id}/questions/{questionId} | host (owner) | 200 | 400, 401, 403, 404, 409 |
| DELETE | /api/v1/question-sets/{id}/questions/{questionId} | host (owner) | 204 | 400, 401, 403, 404, 409 |
| PUT | /api/v1/question-sets/{id}/cover | host (owner) | 200 | 400, 401, 403, 404, 409, 413 |

Titles are 3 to 80 characters. A set is read-only once any session uses it. Edits, deletion, and cover replacement then return `409 QUESTION_SET_IN_USE`.

Both question-bank lists support `page` (default 1), `limit` (default 10, max 50), case-insensitive substring search with `q`, and `order=asc|desc` (default `asc`). Sort fields are `set_id`, `title`, and `created_at` for sets, and `position`, `question_id`, and `question_text` for questions. Pagination metadata includes `page`, `limit`, `total`, and `pages`. An empty result is a successful page. Use `GET /api/v1/question-sets/{id}?include=questions` for the full set with questions and choices.

Create a question with `question_text`, `question_type`, optional `time_limit_sec` (default 20), and `choices`. Send four choices for `MULTIPLE_CHOICE` or two for `TRUE_FALSE`. Each choice has `choice_text` and a boolean `is_correct`, with exactly one correct choice. PATCH accepts any of those question fields and replaces the entire choices array when provided. The server assigns 1-based question positions and 0-based choice indexes.

Upload one PNG or JPEG of up to 1 MiB as the multipart file field `cover`. The set response has a nullable `cover_url`. Resolve that path against the server origin, for example `http://localhost:3001`, to display the cover.

## Headers

| Header | Who sends it | Purpose |
|---|---|---|
| Authorization | authenticated users | Bearer token from `POST /api/v1/auth/login` |
| X-Hub-Key | the Library Hub | Allows reading `/results` |

## API documentation

Start the API with `npm run dev`. On the default local port, open [Swagger UI](http://localhost:3001/api/v1/docs/) or download the [OpenAPI JSON](http://localhost:3001/api/v1/openapi.json).

1. Run `POST /auth/login` in Swagger with a local test account and copy the returned token.
2. Select **Authorize**, paste the JWT into **bearerAuth**, and select **Authorize**. Swagger adds the `Bearer` prefix.
3. Run `GET /auth/me` to verify the signed-in account. For `GET /results`, the separate **hubKey** input takes your local `HUB_API_KEY` value.

The specification uses a relative API server URL, so requests go to the same host that serves the docs.

## Production startup

Set `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, `HUB_API_KEY`, `CORS_ORIGINS`, `ADMIN_SCHOOL_ID`, and `ADMIN_PASSWORD` in the environment. `DATABASE_URL` replaces the individual database settings. Set `DB_SSL=true` when the server requires TLS and presents a trusted certificate. Supply the port through `PORT` when the host assigns one.

Run `npm run start:render`. It applies pending migrations, creates the first admin if needed, and starts the API. It does not run demo seeders. The admin ID uses the `YYYY-NNNN` format, and a new admin password must be at least 12 characters and at most 72 UTF-8 bytes. The checked-in `render.yaml` defines the service and database; set credentials through the host environment.

Verify startup with `GET /api/v1/health`, then sign in through `POST /api/v1/auth/login` using the admin account. In local development, the individual `DB_*` fields continue to work.

## Testing

1. Rebuild your local development database with `npm run db:reset`. This deletes its current data.
2. Start the API with `npm run dev`.
3. Import `postman/grand-heist.postman_collection.json`. Set `baseUrl` to your API base, including `/api/v1`, and set `hubKey` locally if it differs from the development default.
4. Run the whole collection. Its first folder logs in and saves the tokens. Newman resolves the three upload fixtures from `postman/fixtures/` relative to the repository root. In Postman Desktop, reselect them in the multipart request if the saved paths do not resolve.
5. For Week 14 on Windows, use an expendable local development database and run `set "CHECK_WEEK=14"` followed by `npm run check`. Checks A–L should pass. The Play a whole game folder runs a two-player session through completion and verifies it in the Hub results.


### Automated tests

Run these from the repository root with the development PostgreSQL settings in `.env`:

```sh
npm test
npm run test:coverage
```

Jest creates and rebuilds the separate `<DB_NAME>_test` database before each run. The test environment requires the five individual database connection fields and refuses `DATABASE_URL`. Clear that variable from the terminal and leave the example URL commented when testing. For example, `DB_NAME=grand_heist` uses `grand_heist_test` during tests. Use a PostgreSQL account with permission to create this test database.

The unit suites use mocked repositories for registration, login, question validation, scoring, and seat checks. The Supertest suites exercise real HTTP routes against the seeded test database, including accounts, admin roles, question sets, covers, sessions, gameplay, Hub endpoints, and CORS. Test results are also available as HTML in `coverage/index.html` and as summary data in `coverage/coverage-summary.json`.

The official checker still rebuilds its configured development database before running the Play a whole game collection and the isolated Jest suite. Run it only with a disposable development database.

## Deploying to Render

The root `render.yaml` defines the web service and PostgreSQL database. Set
`HUB_API_KEY`, `CORS_ORIGINS`, `ADMIN_SCHOOL_ID`, and `ADMIN_PASSWORD` in the
Render dashboard. Render supplies `DATABASE_URL` and generates `JWT_SECRET`.

On startup, `npm run start:render` runs the migrations and creates the initial
admin. The migrations install the default vault tiers without loading demo
accounts or demo games. Verify the deployment with `GET /api/v1/health`.

## SE1 Portfolio

- [Technical Specification](docs/technical-spec.md)
- [Data Dictionary](docs/data-dictionary.md)
- [API Reference](docs/api-reference.md)
- [User Guide](docs/user-guide.md)
- [SE2 Handoff](docs/se2-handoff.md)
- [Development Journey](docs/development-journey.md)
- [Changelog](CHANGELOG.md)

### System Diagrams

- [Use Case Diagram](docs/diagrams/use-case.png)
- [Class Diagram](docs/diagrams/class.png)
- [Sequence Diagram](docs/diagrams/sequence.png)
- [Activity Diagram](docs/diagrams/activity.png)
- [Entity Relationship Diagram](docs/diagrams/erd.png)
- [Architecture Diagram](docs/diagrams/architecture.png)
- [PlantUML Sources](docs/diagrams/source)