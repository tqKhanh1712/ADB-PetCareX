# PetCareX: Multi-branch Pet Clinic System

A web application for a chain of pet clinics, with separate portals for customers, staff, doctors and managers. It was built for an Advanced Database course to study how indexes change query performance, so it runs against two copies of the same MySQL database: one with added indexes and one without.

## Index benchmark

Median time in milliseconds on 72,000 invoices and 36,000 members. Both databases return identical rows.

| Query | Without added indexes | With added indexes | Speed-up |
| --- | ---: | ---: | ---: |
| Find a member by phone number | 6.96 | 1.13 | 6.2x |
| Latest 20 invoices | 11.64 | 1.19 | 9.8x |
| Vaccinations on one day | 6.25 | 1.24 | 5.1x |
| Revenue of one month, date range | 17.74 | 8.10 | 2.2x |
| Revenue of one month, MONTH()/YEAR() | 69.09 | 71.33 | 1.0x |
| Invoices of one member, newest first | 0.70 | 0.70 | 1.0x |
| Pets of one member | 0.66 | 0.69 | 1.0x |
| Phone search with LIKE '%...%' | 7.79 | 7.62 | 1.0x |

What the numbers show:

- **Indexes help selective lookups and sorted lists.** Finding a member by phone, the latest invoices and one day of vaccinations no longer scan the whole table.
- **Foreign keys already had indexes.** MySQL creates one for every foreign key, so queries by member do not get faster. The "without" database is therefore not free of indexes.
- **The way a condition is written matters.** `MONTH(date) = 6 AND YEAR(date) = 2025` cannot use the date index. The branch revenue and doctor performance reports now use a date range instead.
- **`LIKE '%...%'` cannot use a normal index,** because the start of the value is unknown.

Method and query plans: [docs/benchmark.md](docs/benchmark.md). Measured before the setup script added 600 sample invoices for membership tiers.

## Features

| Portal | Functions |
| --- | --- |
| Customer | Membership tier progress and reminders, online booking, exam history, doctor schedules, product search |
| Staff | Customer lookup and registration, walk-in booking, invoice lookup |
| Doctor | Exam queue, exam results, medical records, medicine search |
| Manager | Revenue by branch and product, doctor performance, salary adjustment |

Business rules live in MySQL: stored procedures for bookings and reports, and triggers for invoice totals, stock levels and membership tiers.

Vaccinations, product sales and staff transfers exist as stored procedures but have no screens yet.

**Stack:** Node.js, Express, MySQL 8.0, React 19, Vite, Docker Compose.

## Business analysis

[docs/ba](docs/ba/README.md) (Vietnamese, English summary) covers requirements with their real status, business rules, use cases, two BPMN 2.0 processes, a data dictionary, report definitions, UAT cases and a gap analysis. It was written after the system was built.

Checking the rules against the running database exposed 9 defects, now fixed. For example, a VIP member lost the tier with the first small purchase of the year, and walk-in customers earned no loyalty points.

## Run it locally

You need Docker and Node.js 22.

```bash
# 1. MySQL on 127.0.0.1:3316
docker compose up -d --wait

# 2. Create and load both databases (about a minute)
cd src/connect
cp index.env.example index.env
cp non-index.env.example non-index.env
npm ci
npm run setup        # drops and recreates all PetCareX tables

# 3. API on :5001 with indexes
cd ../backend
npm ci
ENV_PROFILE=index npm run dev       # PowerShell: $env:ENV_PROFILE='index'; npm run dev

# 4. Web app on :5173 (second terminal)
cd src/frontend
npm ci
npm run dev
```

Set `ENV_PROFILE=non-index` to run the API on :5000 against the other database.

## Test and measure

```bash
cd src/backend && npm test            # API tests against the local MySQL
cd src/connect && npm run benchmark   # rewrites docs/benchmark.md
```

## Limitations

- There is no login. The portal is chosen on the landing page and the API does not check roles, so do not expose it publicly.
- The data is generated. Money columns use `FLOAT`, which is not exact; `DECIMAL` would be the right type for real invoices.
- IDs come from `MAX(id) + 1`, so two simultaneous inserts can collide.

## Team and contributions

University team project, team of 4, December 2025. This repository is a fork of [br1an-nguyen/ADB-PetCareX](https://github.com/br1an-nguyen/ADB-PetCareX), which holds the original team work.

My part in the team project ([@tqKhanh1712](https://github.com/tqKhanh1712)): the SQL script, fixes to stored procedures, database connection and import scripts, and the first API controllers.

Changes made later in this fork (December 2026): Docker setup, one-command database build, benchmark, API tests, corrections to the revenue and summary reports, business analysis documents, and the business rule fixes listed there.

## Repository layout

```
src/backend/    Express API and tests
src/connect/    Tables, procedures, triggers, data import, benchmark
src/frontend/   React application
sql/script.sql  Original SQL Server version of the schema and procedures
docs/           Business analysis and benchmark results
```
