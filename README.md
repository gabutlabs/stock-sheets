# Stock Sheets

A simple Google Sheets-based stock book for small businesses. No additional database is required:
products and all stock movements are stored in the user's own spreadsheet.

![Stock Sheets login](docs/screenshots/login.png)

## Why Stock Sheets?

- **No database** — Google Sheets serves as the storage medium and stock ledger.
- **Users keep ownership of their data** — the app only accesses spreadsheets created or selected
  through the app.
- **Easy to audit** — stock is calculated from inbound and outbound history, not overwritten values.
- **Open source** — free to study, develop, and use as a foundation for small-business needs.

## Features

- Login and reconnect using Google OAuth.
- Product master CRUD.
- Inbound and outbound stock recording.
- Stock preview before and after transactions.
- Prevention of outbound stock exceeding available stock.
- Transaction history with daily, weekly, monthly, and custom range filters.
- Summary of active products, low-stock items, and today's movements.
- Direct button to open the user's spreadsheet.

## How It Works

```text
Browser
   │
   ▼
Google OAuth
   │
   ▼
Google Sheets API
   │
   ▼
User spreadsheet
```

1. The user signs in with a Google account.
2. The app requests the minimum `drive.file` access when a spreadsheet will be used.
3. The app finds or creates a dedicated Stock Sheets spreadsheet.
4. Products are stored as master data, and stock transactions are appended to an append-only ledger.
5. Current stock is calculated with the `total inbound - total outbound` formula.

## Spreadsheet Structure

| Sheet            | Purpose                                                  |
| ---------------- | -------------------------------------------------------- |
| `Products`       | Product master data, units, and minimum stock thresholds |
| `StockMovements` | Ledger for all inbound and outbound transactions         |
| `StockSnapshots` | Stock cache location if needed in the future             |
| `AppMetadata`    | Schema version and application metadata                  |

`StockMovements` is the source of truth. Each transaction has an ID, idempotency key, product,
type, quantity, note, status, user, and recorded timestamp.

## Architecture

```text
src/
├── api/          # Google OAuth, Drive, and Sheets API communication
├── components/   # Presentation and interaction components
├── constants/    # Endpoints and allowed sheet definitions
├── lib/          # Pure utilities
├── router/       # Routing and session guards
├── stores/       # State, loading, error, concurrency, and Pinia orchestration
├── types/        # TypeScript contracts
└── views/        # Login and main workspace
```

Components do not call Google APIs directly. API callers live in `src/api`, while asynchronous
state and business rules are managed by Pinia stores.

## Run in 5 Minutes

Requirements:

- Node.js `^22.18.0` or `>=24.12.0`
- A Google Cloud project with Google Drive API and Google Sheets API enabled

```sh
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:3000`.

Fill `.env` with your OAuth Client ID:

```env
VITE_GOOGLE_CLIENT_ID=your-web-client-id.apps.googleusercontent.com
```

Never add a client secret to the frontend application or repository.

## Google Cloud Configuration

1. Create or select a project in Google Cloud Console.
2. Enable **Google Drive API** and **Google Sheets API**.
3. Configure the OAuth consent screen.
4. Create an OAuth Client ID of type **Web application**.
5. Add `http://localhost:3000` as an Authorized JavaScript origin.
6. For deployment, add the production domain as an Authorized JavaScript origin.

For Google OAuth app verification, use the following public page as the privacy policy URL on the
consent screen:

```text
https://your-production-domain/privacy
```

Make sure ownership of that domain has been verified and the support email address in Google Cloud
Console remains active.

The app uses the `drive.file` scope, so access is limited to files created by or explicitly granted
to the app.

## Commands

```sh
npm run dev             # Development server
npm run build           # Type-check and production build
npm run test:unit -- --run
npm run format
```

## Deployment

Build the app with `npm run build`, then deploy the output as a single-page application. Make sure
the platform routes fallback requests to `index.html` and the production domain is registered in
the list of allowed JavaScript origins in Google OAuth.

Required production environment variable:

```text
VITE_GOOGLE_CLIENT_ID
```

## Security and Sessions

- Google access tokens are stored in `sessionStorage`, not `localStorage`.
- Profiles and spreadsheet identifiers are stored to restore the workspace after reconnecting.
- Google API URLs are restricted through an allowlist.
- Stale responses are ignored or canceled to prevent race conditions.
- Stock mutations use an append-only ledger and idempotency keys.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for how to prepare changes and quality standards.

## License

Released under the [MIT License](LICENSE).
