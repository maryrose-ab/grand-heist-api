# API reference: Grand Heist API 1.0.0

Generated from `src/docs/openapi.yaml` by `npm run docs:api`. Base URL: `/api/v1`. Try every endpoint in Swagger UI at `/api/v1/docs/`.

Every error answers `{ "error": { "code": "...", "message": "..." } }`. "Login" means the header `Authorization: Bearer <token>`.

## Library Hub

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/health` | Check API and database health | nothing | 200, 503 |
| GET | `/game-info` | Read Grand Heist metadata | nothing | 200 |
| GET | `/results` | Read finished games and podiums | X-Hub-Key | 200, 400, 401, 500 |

## Accounts

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| POST | `/auth/register` | Register a new player | nothing | 201, 400, 409, 413, 500 |
| POST | `/auth/login` | Sign in and receive a bearer token | nothing | 200, 400, 401, 413, 500 |
| GET | `/auth/me` | Read the signed-in account | login | 200, 401, 500 |
| GET | `/users` | List user accounts as an admin | login | 200, 401, 403, 500 |
| PATCH | `/users/{id}/role` | Change an account role as an admin | login | 200, 400, 401, 403, 404, 409, 413, 500 |

## Question bank

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/question-sets` | List question sets owned by the signed-in host | login | 200, 400, 401, 403, 500 |
| POST | `/question-sets` | Create a question set as a host | login | 201, 400, 401, 403, 413, 500 |
| GET | `/question-sets/{id}` | Read an owned question set | login | 200, 400, 401, 403, 404, 500 |
| PATCH | `/question-sets/{id}` | Rename an owned question set | login | 200, 400, 401, 403, 404, 409, 413, 500 |
| DELETE | `/question-sets/{id}` | Delete an unused question set | login | 204, 400, 401, 403, 404, 409, 500 |
| PUT | `/question-sets/{id}/cover` | Upload a question-set cover | login | 200, 400, 401, 403, 404, 409, 413, 500 |
| GET | `/question-sets/{id}/questions` | List authored questions in a set | login | 200, 400, 401, 403, 404, 500 |
| POST | `/question-sets/{id}/questions` | Add a question to an unused set | login | 201, 400, 401, 403, 404, 409, 413, 500 |
| PATCH | `/question-sets/{id}/questions/{questionId}` | Update a question in an unused set | login | 200, 400, 401, 403, 404, 409, 413, 500 |
| DELETE | `/question-sets/{id}/questions/{questionId}` | Delete a question from an unused set | login | 204, 400, 401, 403, 404, 409, 500 |
| GET | `/uploads/covers/{filename}` | Read an uploaded cover image | nothing | 200, 404 |

## Sessions

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| POST | `/sessions` | Create a waiting session as a host or admin | login | 201, 400, 401, 403, 404, 409, 413, 500 |
| GET | `/sessions/{code}` | Read session state | nothing | 200, 400, 401, 404, 500 |
| PATCH | `/sessions/{code}` | Start, advance, or end a session | login | 200, 400, 401, 403, 404, 409, 413, 500 |
| GET | `/sessions/{code}/players` | List the players in a session | nothing | 200, 400, 401, 404, 500 |
| POST | `/sessions/{code}/players` | Join a waiting session or rejoin an existing seat | login | 200, 201, 400, 401, 404, 409, 413, 500 |

## Gameplay

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/sessions/{code}/question` | Read the current question without revealing the answer | login | 200, 400, 401, 403, 404, 409, 500 |
| POST | `/sessions/{code}/answers` | Submit a timed answer as a seated player | login | 201, 400, 401, 403, 404, 409, 413, 500 |
| GET | `/sessions/{code}/leaderboard` | Read the session leaderboard | nothing | 200, 400, 401, 404, 500 |

## Documentation

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/openapi.json` | Download the OpenAPI document | nothing | 200 |
| GET | `/docs/` | Open Swagger UI | nothing | 200 |

