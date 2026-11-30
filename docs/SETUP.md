# Setting up a local copy

This guide gets the whole system running on your own computer: the database, the API and the website. It takes about 15 minutes.

## 1. What you need

- **Node.js 20 or newer** (includes npm)
- **MySQL 8** running locally, and the password of a user that can create databases
- **Git**
- Optional: a free **HitPay sandbox** account, only if you want to try online payments

## 2. Get the code

```
git clone https://github.com/treppenwitzism/m-hukos.git
cd m-hukos
```

## 3. Configure the backend

```
cd backend
npm install
```

Copy the example settings file and open the copy:

- macOS and Linux: `cp .env.example .env`
- Windows: `copy .env.example .env`

For a local setup, these are the values that matter:

```
PORT=3000
NODE_ENV=development
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=<your MySQL password>
DB_NAME=restaurant_db
JWT_SECRET=<any long random string>
CLIENT_URL=http://localhost:4200
```

The other settings have working defaults. A full list is in section 10. The `.env` file holds secrets, so never commit it.

## 4. Create the database

The loader script reads the `DB_*` settings from `.env`, creates the database if it doesn't exist, and runs a SQL file. Run both files from `backend/`:

```
node scripts/run-sql.js ../database/schema.sql
node scripts/run-sql.js ../database/seed.sql
```

- `schema.sql` creates every table.
- `seed.sql` loads the menu: the categories, dishes, prices and points settings.

You should see `Ran ... on restaurant_db` twice.

## 5. Create accounts

Customers can sign up on the website, but admin and staff accounts are created with a script:

```
node scripts/create-user.js "Admin" admin@example.com <password> admin
node scripts/create-user.js "Staff" staff@example.com <password> staff
node scripts/create-user.js "Customer" customer@example.com <password> customer
```

The role is `customer`, `staff` or `admin`, and the password needs at least 8 characters. Running the script again for the same email **resets that account's password and role**. That is also how a forgotten password is reset.

## 6. Start the backend

```
npm run dev
```

`npm run dev` restarts the server when you change a file. For a plain start use `npm start`. Check that it works by opening http://localhost:3000/api/health in a browser. It should show:

```
{"status":"ok","database":"connected"}
```

Leave this terminal running.

## 7. Start the website

In a second terminal:

```
cd frontend
npm install
npm start
```

Open http://localhost:4200. The website talks to the API at `http://localhost:3000/api`, which is set in `frontend/src/environments/`.

## 8. Try it out

Log in with the accounts from step 5.

1. **Customer:** add dishes to the cart, check out and choose **pay at the counter**. The order page shows a QR code.
2. **Staff:** open the Staff screen and scan the QR code, or enter its token. The screen shows the amount to collect, and one tap collects and hands the order over. Scanning the same code again says it was already handed over.
3. **Admin:** open the Admin screens. Edit a price, promote a dish, give a customer points on the Users page, then open the Audit log to see those changes recorded.

Camera scanning only works on `localhost` or on an https address.

## 9. Online payments (optional)

Online payments use HitPay. Without a key, everything else still works with counter payments.

1. Create a HitPay **sandbox** account and copy its API key.
2. Set these in `backend/.env` and restart the backend:

```
HITPAY_API_KEY=<your sandbox key>
HITPAY_API_URL=https://api.sandbox.hit-pay.com/v1
CLIENT_URL=http://localhost:4200
```

`CLIENT_URL` must be exactly the website's address, because HitPay sends the customer back there after paying.

To test without HitPay at all:

- Set `onlinePaymentsEnabled: false` in the frontend's environment file to hide the online option, or
- While not in production, call `POST /api/dev/orders/<order id>/mark-paid` with an admin login token to mark an online order as paid.

## 10. Reference

### Scripts

| Command | Where | What it does |
| --- | --- | --- |
| `npm run dev` | `backend/` | Starts the API and restarts it on changes |
| `npm start` | `backend/` | Starts the API |
| `node scripts/create-user.js "Name" email password role` | `backend/` | Creates an account, or resets the password and role of an existing one |
| `node scripts/run-sql.js path/to/file.sql` | `backend/` | Runs a SQL file against the database in `.env`, creating the database if needed |
| `npm start` | `frontend/` | Starts the website on port 4200 |
| `npm run build` | `frontend/` | Builds the production website into `dist/<project-name>/browser` |

The same scripts work against a hosted database if you set the `DB_*` variables, and `DB_SSL=true` for TiDB Cloud, in the terminal before running them. In PowerShell:

```
$env:DB_HOST='<host>'; $env:DB_PORT='4000'; $env:DB_USER='<user>'; $env:DB_PASSWORD='<password>'; $env:DB_NAME='restaurant_db'; $env:DB_SSL='true'
```

### Environment variables (backend)

| Variable | Default | Meaning |
| --- | --- | --- |
| `PORT` | 3000 | Port the API listens on |
| `NODE_ENV` | development | Set to `production` when hosted |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | | Database connection |
| `DB_SSL` | unset | Set to `true` for hosted databases such as TiDB Cloud |
| `JWT_SECRET` | | Signs login tokens. In production it must be random and at least 32 characters |
| `JWT_EXPIRES_IN` | 7d | How long a login lasts |
| `CLIENT_URL` | http://localhost:4200 | The website's address. Used for QR links, the HitPay return link and CORS. In production it must be https, with no trailing slash |
| `CORS_ORIGINS` | unset | Extra allowed website addresses, comma separated |
| `TRUST_PROXY` | 0 | Set to `1` behind a hosting proxy |
| `HITPAY_API_KEY`, `HITPAY_API_URL` | | HitPay credentials and address |
| `QR_TOKEN_TTL_HOURS` | 24 | How long a QR code stays valid |
| `PENDING_ONLINE_MINUTES` | 60 | Unpaid online orders expire after this long |
| `PENDING_COUNTER_HOURS` | 24 | Unpaid counter orders expire after this long |

In production the server refuses to start with a weak `JWT_SECRET` or a non-https `CLIENT_URL`, and tells you why.

## 11. Smoke test

Run this once to check a fresh setup:

- [ ] `/api/health` reports the database as connected
- [ ] A new customer can sign up, log out and log back in
- [ ] The menu loads, search works, and a dish page opens
- [ ] A counter order gets a QR code
- [ ] Staff can hand the order over, and a second scan is refused
- [ ] The customer's points go up after the order
- [ ] An admin can change a price, and the menu shows the new price
- [ ] The Audit log shows that change
- [ ] A customer opening `/admin` is sent away
- [ ] The site is usable at phone width

## 12. Troubleshooting

| Problem | Fix |
| --- | --- |
| The site says "Cannot reach the server" | The backend isn't running, or the website's `apiUrl` is wrong. Open `/api/health` to check |
| A CORS error appears in the browser console | `CLIENT_URL` must match the website's address exactly, with no trailing slash |
| The server stops at startup with "Missing in .env" | Fill in the variables it lists |
| "Access denied for user" | `DB_USER` or `DB_PASSWORD` is wrong |
| Port 3000 is already in use | Change `PORT` in `.env`, and the frontend's `apiUrl` to match |
| Login says "Too many attempts" | Wait 15 minutes, or restart the backend in development |
| A hosted database refuses the connection | Set `DB_SSL=true`, and use the full user name including its prefix |
| An online payment finishes but the order stays pending | Check `HITPAY_API_KEY` and the backend's log. The order page rechecks every few seconds |
| The QR scanner can't open the camera | Use `localhost` or an https address |

To start over with an empty database, drop it in your MySQL client with `DROP DATABASE restaurant_db;` and repeat steps 4 and 5.

## 13. Deploying your own copy

The live demo uses three free services.

1. **Database:** a TiDB Cloud Starter instance (MySQL-compatible). Load `schema.sql` and `seed.sql` with the script from step 4, with the `DB_*` variables and `DB_SSL=true` set.
2. **API:** a Render web service. Set the root directory to `backend`, the build command to `npm install`, the start command to `npm start`, and the health check path to `/api/health`. Add the environment variables from section 10 with `NODE_ENV=production` and `TRUST_PROXY=1`.
3. **Website:** a Render static site. Set the root directory to `frontend`, the build command to `npm install && npm run build`, and the publish directory to `dist/<project-name>/browser`. Add a rewrite rule from `/*` to `/index.html`. Before building, set `apiUrl` in the production environment file to the API's address.

Create the admin and staff accounts with `scripts/create-user.js` against the hosted database, and keep HitPay on its sandbox until the restaurant has a verified business account.