# Meridian

Meridian is the operating desk for a testing and certification consultancy. It keeps leads, customers, a customer drive, projects, partner-laboratory testing, BIS / WPC / EPR / LMPC files, the team, quotations and collections in one place.

## Stack

Laravel 13, Inertia.js 3, React 19 and TypeScript, Tailwind CSS, shadcn/ui and Radix UI, PostgreSQL, TanStack Table, Recharts, React Hook Form, Zod, Vite, Redis, and the Laravel scheduler.

## Desk

| Area           | What it holds                                                            |
| -------------- | ------------------------------------------------------------------------ |
| Dashboard      | Pipeline, collections, laboratory load, and work that needs a person     |
| Leads          | Stages, follow-ups, and conversion into a customer                       |
| Customers      | Profile, contacts, projects, tests, certificates, and the customer drive |
| Projects       | Work and tasks for an engagement                                         |
| Testing        | Which customer, which standard, which partner laboratory, at what price  |
| Laboratories   | Standards each laboratory tests, with price and turnaround               |
| Certifications | BIS, WPC, EPR and LMPC stages                                            |
| Team           | Capacity and open work                                                   |
| Finance        | Running letterhead quotation, PDF, invoices and payments                 |
| Knowledge      | SOPs, technical notes and templates                                      |

A customer drive is created with locked folders (Contracts, Test reports, Certificates, Artwork & labels, Correspondence, Quotations). Uploads stay on that customer. A quotation recalculates GST as lines change, downloads as a letterhead PDF, and can be filed into the Quotations folder.

## Demo accounts

Password for every seeded account is `password`.

- `meera.shah@meridian.test` — Director
- `arjun.mehta@meridian.test` — Engagement manager
- `kavya.iyer@meridian.test` — Consultant
- `rohan.das@meridian.test` — Finance
- `nisha.rao@meridian.test` — Lab coordinator

## Local setup

```bash
composer install
cp .env.example .env
php artisan key:generate
npm install
npm run build
```

The example environment uses SQLite so tests and the default setup run without extra services. For the desk itself, use PostgreSQL and Redis:

```
DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=meridian
DB_USERNAME=meridian
DB_PASSWORD=meridian
CACHE_STORE=redis
QUEUE_CONNECTION=redis
```

Then:

```bash
php artisan migrate --seed
php artisan serve
npm run dev
php artisan queue:work
php artisan schedule:work
```

`meridian:dispatch-reminders` runs daily at 08:15 and queues follow-ups, tests due within three days, certificates expiring within 45 days, and overdue invoices.
