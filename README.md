# Mr. Hungry Kitchen: Online Ordering System

*Satisfy Every Craving.* A web app for a restaurant. Customers order ahead, pay at the counter or online, and pick up with a QR code. Staff scan the code to hand over the order, and the admin manages the menu, orders, users, points and reviews.

**Live demo:** https://mr-hungry-kitchen-bxr4.onrender.com

The demo runs on free hosting, so the first load after a quiet period can take about a minute while the server wakes up. Online payments run in HitPay's test mode, so no real money moves. Demo logins are provided separately.

## Features

**Customers**
- Browse and search the menu, with category filters and promoted dishes on top
- Order for now or schedule a pickup time
- Pay at the counter or online through HitPay
- Pick up with a QR code
- Earn points on orders and redeem points for free dishes
- Review dishes after pickup

**Staff**
- Scan an order's QR code, collect payment if needed and hand the order over in one step

**Admin**
- Edit prices, availability, categories and promoted dishes
- Set how many points each dish earns and what it costs to redeem
- View and filter orders, manage users and roles, adjust points
- Hide or show reviews
- Audit log: an Activity view and a Developer log

## Tech stack

| Part | Technology |
| --- | --- |
| Frontend | Angular (standalone components, signals) |
| Backend | Node.js and Express (JavaScript) |
| Database | MySQL 8 (TiDB Cloud when hosted) |
| Payments | HitPay (sandbox) |
| Hosting | Render (API and website), TiDB Cloud (database) |

## Project structure

```
m-hukos/
├── backend/    Express API: routes, controllers, services, models, jobs, scripts
├── frontend/   Angular website: core services, layouts, pages
├── database/   schema.sql (all tables) and seed.sql (the menu)
└── docs/       SETUP.md: full local setup guide
```

## Quick start

You need Node.js 20 or newer, MySQL 8 and Git. The full guide is in [docs/SETUP.md](docs/SETUP.md).

```
git clone https://github.com/treppenwitzism/m-hukos.git
cd m-hukos/backend
npm install
cp .env.example .env
```

On Windows, use `copy .env.example .env`. Edit `.env` and set your MySQL password and a JWT secret, then:

```
node scripts/run-sql.js ../database/schema.sql
node scripts/run-sql.js ../database/seed.sql
node scripts/create-user.js "Admin" admin@example.com <password> admin
npm run dev
```

In a second terminal:

```
cd m-hukos/frontend
npm install
npm start
```

Open http://localhost:4200 and log in with the admin account you just created.

## Documentation

- [docs/SETUP.md](docs/SETUP.md): local setup, scripts, environment variables, troubleshooting and a smoke test

## Known limitations

- Payments are in HitPay's test mode. Going live needs the restaurant's own verified HitPay business account.
- Refunds are manual. If an order is paid after it was cancelled or expired, the Developer log flags it.
- There is no self-service password reset. Free hosting blocks outgoing email, so an admin resets a password with `scripts/create-user.js`.
- There are no email or push notifications. The order page refreshes itself while waiting for payment.
- There is no automated test suite. Testing was a written end-to-end checklist (see the smoke test in docs/SETUP.md).
- On free hosting, the API sleeps after 15 minutes without traffic and takes about a minute to wake.