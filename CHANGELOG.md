# Changelog

All notable changes to the Grand Heist API are documented here.

## 1.0.0 - SE1 final build

### Added

- PostgreSQL schema and seed data for the Grand Heist game.
- Hub Contract endpoints for health, game information, and game results.
- Account registration, bcrypt password hashing, JWT authentication, and role management.
- Question-set management, pagination, searching, sorting, nested question management, and cover uploads.
- Game sessions, player joining and rejoining, timed questions, answer submission, scoring, and leaderboard.
- Jest unit tests and Supertest HTTP integration tests.
- OpenAPI 3 documentation and Swagger UI covering 29 operations.
- Render deployment configuration and a migration for default vault tiers.
- SE1 technical specification, data dictionary, API reference, user guide, SE2 handoff, and six PlantUML diagrams.

### Verification

- Week 15 checker: 51 passed, 0 failed.
- Jest: 38 tests across 11 suites, with 93.18% line coverage.
- Local Postman collection: 119 requests, 241 assertions, 0 failures.
- Live Render game: 20 assertions passed, including completion through the Hub results endpoint.

