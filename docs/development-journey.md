# Development journey: Grand Heist API

Student: Mary Rose A. Bellezo · Section: 3-2 · Group: Group 8

One entry per milestone, written the week you did it. Newest at the bottom.

## M1 · Accounts, passwords and tokens

- Dates worked: December 1–2, 2026 · Time spent: [enter your actual hours]
- Goal: Replace the Week 11 demo header with account registration, login, and role-based access.
- What I built: Added registration, login, and profile lookup, plus admin-only account listing and role changes. Updated protected routes to use Bearer tokens and expanded the Postman collection to cover the account flows.
- Evidence: Kit setup `d9be952` · Database changes `5a1fbb1` · JWT and account routes `7ff42d4` · [Postman commit in the PR commit list](https://github.com/maryrose-ab/grand-heist-api/pull/5/commits) · [Week 12 authentication PR #5](https://github.com/maryrose-ab/grand-heist-api/pull/5)
- Problem I hit: The kit's user model assumed a `created_at` column and omitted `username`. Grand Heist already required `username`, had a `password_hash` column, and had no `created_at` column.
- How I solved it: Compared the kit model with the Grand Heist migrations. Kept the required fields, added automatic username generation for new accounts, and used a separate migration and seeder to support authentication.
- Decision I made and why: Kept role values lowercase in PostgreSQL so the original seeders still work. The API returns `PLAYER`, `HOST`, and `ADMIN`, so the model handles the conversion between the database and the API.
- Changes to my design set: Added the `ADMIN` role, made `password_hash` nullable, and added five account and admin endpoints to the API.
- Verification: The local Week 12 checker reported 38 passed and 0 failed. The Postman collection ran 69 requests and passed all 150 assertions.
- What I would explain to a classmate: Login issues a signed token that identifies the account. On a protected request, the API verifies the token and reads the role from the database, so a role change takes effect even with a token issued earlier.
- AI assistance: I used ChatGPT to compare the kit with the existing schema, draft and verify the Week 12 code and Postman cases, and guide me through the Git steps. I applied the files and ran the checker locally.

## M2 · The question bank

- Dates worked: December 2, 2026 · Time spent: [enter actual hours]
- Goal: Let hosts browse, search, and manage questions and choices in their own question sets.
- What I built: Added paginated question-set and question lists with search and sorting, nested question and choice management, and PNG/JPEG cover uploads. Added a migration that assigns positions to existing questions and adds a nullable `cover_url` to question sets.
- Evidence: Database and models `f9c45c1` · Question-bank API `1e22754` · Postman coverage `ac149ad` · API documentation `eb69b25` · PR: [add link after opening]
- Problem and fix: The first verification run returned `400` for valid paginated requests. The page check was reading the query value as text. Moving the range check into the shared validator before converting the value to an integer fixed both list endpoints.
- Design decision: Store each question’s position in the database and assign it on the server. This gives gameplay a consistent order and means the API must renumber later questions after a deletion.
- Verification: The migration ran successfully on my local database. The Week 13 checker passed A–I, with 91 Postman requests and 191 assertions passing. Check J is pending for the M3 gameplay run.
- AI assistance: I used ChatGPT to draft and test the M2 implementation and Postman cases. I applied the changes, ran the migration and checker locally, and committed the files on `feature/question-bank`.

## M3 · Gameplay

- Dates worked: December 2, 2026 · Time spent: [enter actual hours]
- Goal: Let two players play a complete timed game and verify that it appears in the Hub results.
- What I built: Added session question tracking, one-at-a-time advancement, a current-question endpoint, server-side answer scoring, and a leaderboard with shared ranks for ties. Extended the Postman collection to play a complete two-player game.
- Evidence: Session migration and models `07b6483` · Gameplay API `e5e26b5` · Postman coverage `92d0080` · Gameplay documentation `4e0aaa3` · PR: [add link after opening]
- Problem and fix: A player could submit the same answer twice at nearly the same time. The database’s unique constraint rejects the duplicate, and the API saves the answer and updates the score in one transaction. An isolated test confirmed that one request succeeded and the other returned `409 ALREADY_ANSWERED`.
- Design decision: Used the existing zero-based choice index as `choice_id`, scoped to its question. The server calculates points using the question’s recorded start time, and wrong or late answers earn zero.
- Changes to my design set: Added `current_position` and `question_started_at` to sessions. Added endpoints for the current question, answer submission, and the leaderboard. Expanded the session PATCH endpoint to advance questions.
- Verification: The local Week 13 checker passed all 39 checks across A–J. Newman passed 119 requests and 241 assertions with zero failures. Check J found game `673708` with two completed players.
- What I would explain to a classmate: Saving an answer and updating the score together means both changes succeed or both roll back. A duplicate answer cannot award points twice.
- AI assistance: I used ChatGPT to draft and verify the gameplay implementation and Postman cases. I applied the files, ran the checker locally, and committed the changes on `feature/gameplay`.

## M4 · Automated tests and server preparation

## M5 · API documentation and deployment

## M6 · The SE1 portfolio and the release

## M7 · The Test Report