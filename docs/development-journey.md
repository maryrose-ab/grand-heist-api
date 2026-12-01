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

## M4 · Automated tests and server preparation

## M5 · API documentation and deployment

## M6 · The SE1 portfolio and the release

## M7 · The Test Report