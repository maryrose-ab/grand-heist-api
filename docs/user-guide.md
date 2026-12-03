# User guide: Grand Heist API

This guide uses paths relative to the live API base, `https://grand-heist-maryrose-ab.onrender.com/api/v1`. Use [Swagger UI](https://grand-heist-maryrose-ab.onrender.com/api/v1/docs/) to try the API. In Swagger, use **Authorize** to enter the token returned by login. Outside Swagger, send `Authorization: Bearer <token>` on protected requests. Write requests use JSON unless stated otherwise.

## Players

1. **Register.** Send `POST /auth/register` with `school_id` (YYYY-NNNN), `full_name`, `email`, and `password`. Use a password of 8–72 characters with a letter and a number, and no more than 72 UTF-8 bytes. A new account is always a PLAYER. `SCHOOL_ID_TAKEN` or `EMAIL_TAKEN` means the value is already registered. For `VALIDATION_FAILED`, correct the fields named in the error details.
2. **Log in.** Send `POST /auth/login` with your school ID and password. Keep the returned token private and use `GET /auth/me` to check which account and role it represents. `INVALID_CREDENTIALS` means login failed; `INVALID_TOKEN` on a protected request means you should log in again.
3. **Join a game.** Send `POST /sessions/{code}/players` with a nickname of 2–20 characters. A new seat returns `201`; joining again with the same account returns the same seat with `rejoined: true` and `200`. For `SESSION_NOT_FOUND`, check the six-digit code. For `NICKNAME_TAKEN`, choose another nickname. A new player cannot enter after play starts (`SESSION_NOT_JOINABLE`), after the game ends (`SESSION_ENDED`), or when the room is full (`SESSION_FULL`).
4. **Play and submit one answer per question.** After the host starts, call `GET /sessions/{code}/question`. Read the server's `question_started_at`, `time_limit_sec`, and choice IDs. Send `POST /sessions/{code}/answers` with only `question_id` and `choice_id`. The server awards points for correct answers received within the time limit. A wrong or late answer earns zero points. On `NOT_CURRENT_QUESTION`, refresh the active question. On `ALREADY_ANSWERED`, wait for the next question. `FORBIDDEN` can mean you have no seat.
5. **Check your score.** Call `GET /sessions/{code}/leaderboard` to view rankings. Equal scores share a rank. After a nonempty game ends, the Hub marks a player complete only if they submitted an answer to every question in that set. Correctness and completion are separate.

## Hosts

1. **Prepare a question set.** Sign in as a HOST. Use `GET /question-sets` to list your sets and `POST /question-sets` with a title to create one. Use the returned `id` for the set. Use `POST /question-sets/{id}/questions` with `question_text`, `question_type`, `choices`, and optionally `time_limit_sec`. Send four choices for `MULTIPLE_CHOICE` or two for `TRUE_FALSE`, each with `choice_text` and `is_correct`; mark exactly one correct. `INVALID_CHOICE_COUNT` and `INVALID_CORRECT_CHOICE` identify those mistakes. `QUESTION_SET_IN_USE` blocks changes to questions once the set has been used in a session.
2. **Add a cover if needed.** Send `PUT /question-sets/{id}/cover` as multipart form data with a single file field named `cover`. Use a PNG or JPEG no larger than 1 MiB. The API returns a `cover_url` rooted at the web service origin. `COVER_REQUIRED`, `INVALID_FILE_TYPE`, or `FILE_TOO_LARGE` identifies what to fix.
3. **Open the lobby.** Send `POST /sessions` with `set_id` set to the question set's `id`. Show the returned `code` to players and check attendance with `GET /sessions/{code}/players`. If you receive `FORBIDDEN`, check that you own the question set.
4. **Run the game.** Send `PATCH /sessions/{code}` with `{"status":"playing"}`. `NO_QUESTIONS` means the set needs at least one question. To advance from question 1, send `{"current_position":2}` to the same route. Send only one field per update and advance by one position at a time. `NOT_NEXT_QUESTION` rejects a skipped position, and `NO_MORE_QUESTIONS` means there is no next question.
5. **End and review.** After players have had a chance to answer the final question, send `PATCH /sessions/{code}` with `{"status":"ended"}`. Read the leaderboard for scores. An ended session cannot be restarted or advanced (`SESSION_ENDED`).

## Admins

1. **Sign in as the initial admin.** The server creates the first admin from deployment environment settings when the account does not exist. Use `POST /auth/login`; normal registration does not create an admin. Verify the ADMIN role through `GET /auth/me`.
2. **Manage roles.** Call `GET /users` to find the numeric `user_id`. Send `PATCH /users/{id}/role` with a role such as `{"role":"HOST"}`. A non-admin receives `FORBIDDEN`, a missing target returns `USER_NOT_FOUND`, and an admin cannot alter their own role (`SELF_ROLE_CHANGE`). Role changes are read from the database on later authenticated requests.

## The Library Game Hub

1. **Identify the build.** Call `GET /game-info` for the game and developer metadata and `GET /health` for service and database status.
2. **Read finished games.** From the Hub or another trusted server, call `GET /results` with the `X-Hub-Key` header. Optionally add `since` as an ISO 8601 timestamp, such as `?since=2026-12-03T00:00:00Z`, to get games that ended strictly after that time. A bad timestamp returns `INVALID_SINCE`. Never put the Hub key in browser code.
3. **Read the response.** Each game lists its `session_code`, start and end times, player scores, completion flags, ranks, and podium. Only completed players receive a rank; equal qualifying scores share a rank.

## When something goes wrong

The API returns errors in the form `{"error":{"code":"...","message":"..."}}`. Some validation failures also include `error.details`. Read the code as well as the HTTP status.

| HTTP status | Common codes | What to do |
|---|---|---|
| 400 | `VALIDATION_FAILED`, `INVALID_CHOICE`, `INVALID_SINCE` | Correct the request fields. Refresh the current question if the choice is no longer valid. |
| 401 | `AUTH_REQUIRED`, `INVALID_TOKEN`, `INVALID_CREDENTIALS`, `HUB_KEY_REQUIRED` | Use the correct sign-in or Hub authentication method. Verify the secret privately. |
| 403 | `FORBIDDEN` | Check role, ownership, or whether you joined the game. |
| 404 | `SESSION_NOT_FOUND`, `QUESTION_SET_NOT_FOUND`, `QUESTION_NOT_FOUND` | Verify the code or ID before trying again. |
| 409 | `NICKNAME_TAKEN`, `QUESTION_SET_IN_USE`, `SESSION_NOT_PLAYING`, `ALREADY_ANSWERED` | Read the code, refresh game state where relevant, and do not blindly repeat the write. |
| 413 | `FILE_TOO_LARGE` | Resize the cover image or choose a smaller file. |

For every operation and its response statuses, see the [API reference](api-reference.md).

