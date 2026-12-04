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
- Goal: Let two players complete a timed game and verify that it appears in the Hub results.
- What I built: Added session question tracking, one-at-a-time advancement, a current-question endpoint that hides the correct answer, server-side scoring, and a leaderboard with shared ranks for ties. Extended Postman to play a complete two-player game.
- Evidence: Session migration and models `07b6483` · Gameplay API `e5e26b5` · Postman coverage `92d0080` · Gameplay documentation `4e0aaa3` · [Merged gameplay PR #8](https://github.com/maryrose-ab/grand-heist-api/pull/8)
- Problem and fix: Two answer requests can arrive almost simultaneously. The database’s unique constraint rejects the duplicate, and the API records the answer and updates the score in one transaction. A concurrent submission test returned one successful response and one `409 ALREADY_ANSWERED`.
- Design decision: Used the existing zero-based choice index as `choice_id` within each question. The server measures elapsed time and awards zero points for wrong or late answers.
- Changes to my design set: Added `current_position` and `question_started_at` to sessions. Added current-question, answer, and leaderboard routes. Extended the session PATCH route to advance questions.
- Verification: The local Week 13 checker passed all 39 checks across A–J. Newman passed 119 requests and 241 assertions with zero failures. Check J found game `673708` with two completed players.
- What I would explain to a classmate: An answer and its score update succeed or roll back together, so a duplicate submission cannot award points twice.
- AI assistance: I used ChatGPT to draft and verify the gameplay implementation and Postman cases. I applied the files, ran the checker locally, and committed the changes on `feature/gameplay`.

## M4 · Automated tests and server preparation
### Server preparation

- Added Helmet and configured CORS to allow only origins listed in `CORS_ORIGINS`.
- Added `DATABASE_URL` support for the API and Sequelize CLI. Prepared `start:render` to apply migrations, create the first admin, and start the server. Added the Render Blueprint for Week 15.
- The development database initially rejected an outdated password after the PostgreSQL password reset. Updating the private `.env` and clearing the terminal override restored the connection.
- Production rehearsal: Created a separate local database, ran the migrations, and verified that `/health` returned `200` with `database: up`. Admin login returned `200` with role `ADMIN`.
- Week 14 verification: 41 checks passed. A–J and both CORS checks under L passed. Newman ran 119 requests and 241 assertions with zero failures. K is pending for the automated-tests branch.
- AI assistance: I used ChatGPT to prepare the server changes and troubleshoot the local rehearsal. I applied the changes and verified startup, admin login, and the checker locally.

### Automated testing

- Configured Jest to rebuild `grand_heist_test` before each run. The test setup rejects `DATABASE_URL` so a deployment connection cannot become the reset target.
- Added mocked unit tests for registration and login, question validation, scoring boundaries, and rejecting answers from unseated players. Added Supertest coverage for accounts, admin roles, question sets, cover uploads, sessions, gameplay, and Hub endpoints.
- Local verification: 33 tests passed across 10 suites. Coverage was 90.82% statements, 71.80% branches, 96.37% functions, and 91.70% lines.
- Official Week 14 checker: 45 passed, 0 failed. Newman passed 119 requests and 241 assertions. Check J found game `579445` with two completed players.
- Evidence: Test configuration `[hash]` · Unit tests `[hash]` · HTTP tests `[hash]` · PR `[add link after opening]`
- AI assistance: I used ChatGPT to prepare and verify the test files. I applied the update and ran Jest, coverage, and the official checker on my computer.

## M5 · API documentation and deployment

### Week 15 · API documentation

- Goal: Document the Grand Heist API so another developer can explore and test its endpoints without reading the source code.
- What I built: Wrote an OpenAPI 3 specification for 29 operations, with request parameters, examples, and response details. Mounted Swagger UI and the OpenAPI JSON endpoint before the authentication middleware, and added automated tests for both documentation endpoints.
- Design decision: The documentation is public, but protected API operations still require the correct credentials. In Swagger, I used a Bearer token from the local demo host login to call `GET /auth/me`.
- Verification: The Week 15 checker reported 48 passed and 1 pending deployment check. Checks A–M passed. Jest passed all 38 tests across 11 suites with 93.18% line coverage. Postman ran 119 requests and passed all 241 assertions. In Swagger, `POST /auth/login` and `GET /auth/me` both returned `200 OK`, and the profile showed the `HOST` role.
- Remaining work: Check N is pending because the README does not yet have a live Render API URL. I will add it after verifying the deployment.
- AI assistance: I used ChatGPT to help draft the OpenAPI spec, add documentation tests, and troubleshoot the local demo login. I applied the changes and ran the checker and Swagger verification locally.


### Week 15 · Render deployment

- What I built: Moved the default vault tiers into a migration so a fresh deployment can accept player joins without demo seeds. Deployed the API and PostgreSQL through the Render Blueprint and documented the live URL, Swagger UI, and deployment steps in the README.
- Problem and fix: The `EASY` tier needed for player joins originally came from the demo seeder, which production does not run. I moved the required tiers into a migration and kept demo accounts and games in the seeder. The first deployment-branch check also returned `404` for Swagger because the docs changes had not reached that branch. I brought in the updated `main` after the docs PR was merged and reran the checker.
- Design decision: Install required game reference data during migration, but keep test accounts and games out of production startup. This lets an empty database support gameplay without loading demo credentials.
- Changes to the design set: No table or endpoint changes in the deployment PR. Only the source of the default vault-tier rows changed.
- Verification: The fresh-database rehearsal passed all 20 assertions. The Render deployment reported the database `up`, and the live Postman run passed all 20 assertions, including confirmation that both players completed the game in Hub `/results`. The final Week 15 checker reported 51 passed, 0 failed, with M and N both passing.
- Evidence: Deployment PR: [paste PR URL]. Vault-tier migration: [paste commit hash]. README deployment update: [paste commit hash].
- AI assistance: I used ChatGPT to help draft the migration, prepare the Postman collections, and diagnose the missing Swagger changes. I applied the changes and ran the local and live checks myself.


## M6 · The SE1 portfolio and the release

## M6 · The SE1 portfolio and the release

- Dates worked: December 4, 2026 · Time spent: [enter actual hours]
- Goal: Complete the SE1 portfolio based on the implemented Grand Heist API, then prepare the verified v1.0.0 release.
- What I built: Added documentation generator commands and generated the API reference and data dictionary. Described 97 columns across 19 database tables. Completed the technical specification, user guide, and SE2 handoff. Added six PlantUML diagrams with editable sources, updated the changelog, and linked the portfolio from the README.
- Evidence: PlantUML diagrams `52df45b` · [add portfolio document commit hashes] · [add PR URL after opening]
- Problem I hit: The original documentation templates contained placeholders, and Git could not find the diagrams before they were copied into the correct project directory.
- How I solved it: Generated the reference files from the actual database and OpenAPI specification, replaced the placeholders with descriptions specific to Grand Heist, and placed all six rendered diagrams and their PlantUML sources under `docs/diagrams/`.
- Decision I made and why: I used PlantUML to keep editable diagram sources alongside the PNG exports. This makes the diagrams easier to maintain during SE2. I also retained the generated data dictionary and API reference so the documentation remains aligned with the database and API specification.
- Changes to my design set: Updated the use case, class, sequence, activity, ERD, and architecture diagrams to represent the implemented API. Documented the equipment-related tables without claiming that their gameplay endpoints are already implemented.
- Verification: The Week 16 checker reported 55 passed and 0 failed. All checks A–O passed. Jest had 38 passing tests across 11 suites, with 93.18% line coverage. The Postman collection passed 241 assertions across 119 requests. Check O confirmed all five portfolio documents, 19 database tables, and six diagrams.
- What I would explain to a classmate: A software portfolio should describe the system as it is actually implemented, not only its original design. Generated references and version-controlled diagram sources help keep the documentation accurate as the project changes.
- AI assistance: I used ChatGPT to help describe database columns, draft portfolio documents, prepare PlantUML diagrams, and review the requirements. I applied the files, reviewed the changes, and ran the checker locally.
- Release: The v1.0.0 tag and GitHub release will be created after the portfolio PR is merged and the final commit on main is verified.


## M7 · The Test Report

- Dates worked: December 3–4, 2026 · Time spent: [Enter actual hours worked]
- Goal: Verify that Grand Heist API v1.0.0 works correctly and is ready to serve as the backend for SE2.
- What I built: Completed the final API test report in `docs/test-report.pdf`, following the official CS313 Test Report Template. Documented manual testing, automated regression, unit and integration tests, code coverage, Swagger verification, security checks, and live deployment results.
- Evidence: Release `v1.0.0` · Tested commit `da465fc` · Test report commit `529ed01` · Pull request link to be added after opening the PR.
- Testing results:
  - Manual Postman testing: 29 documented scenarios passed.
  - Postman Collection Runner: 119 requests and 241 assertions passed.
  - Newman: 241 assertions passed with zero failures.
  - Jest and Supertest: 38 tests passed across 11 test suites.
  - Code coverage: 92.36% statements, 71.66% branches, 96.89% functions, and 93.18% lines.
  - Local checker: 55 checks passed, covering A–O.
  - GitHub Actions: 27 checks passed, covering A–G.
  - Render live-game verification: 20 assertions passed.
- Problem I hit: My initial Newman run failed because the Hub key was incorrect. I also identified coverage gaps in the database configuration and session service files.
- How I solved it: Used the correct environment-specific Hub key and reran Newman successfully. Reviewed the HTML coverage reports to identify the exact uncovered lines and documented the remaining testing gaps.
- Decision I made and why: I kept the tested release unchanged and reported the actual results and limitations instead of modifying the checker or overstating coverage.
- Changes to my design set: No changes to the ERD, data dictionary, or endpoint design were required during this milestone. Added the final test report as verification evidence.
- What I would explain to a classmate: A successful test does not always return HTTP 200. An expected 400, 401, 403, or 409 response also demonstrates that validation and authorization rules are working correctly.
- AI assistance: ChatGPT helped organize the test report, interpret coverage results, and prepare documentation. The recorded test results and screenshots were obtained from my own API testing and deployment.