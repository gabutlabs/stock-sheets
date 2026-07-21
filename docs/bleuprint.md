# Stock Sheets Application Blueprint

## Purpose

The application allows customers to manage products, inventory, incoming goods, and stock movements through a web interface, with the dashboard serving as the main page. Customers sign in using Google OAuth, and the application uses Google Sheets as its storage medium and inventory ledger.

## Main Flow

```mermaid
flowchart TD
    A([Customer]) --> B[/Sign in with Google OAuth/]
    B --> C[Process sign-in]
    C --> D{Sign-in successful?}
    D -- No --> E[Display sign-in failure]
    E --> B
    D -- Yes --> F{Spreadsheet available?}
    F -- No --> G[/Create spreadsheet/]
    G --> H[Initialize spreadsheet structure]
    H --> I[Dashboard]
    F -- Yes --> I
    I --> K[Product and inventory CRUD]
    I --> L[Incoming goods and stock movements]
    K --> J[(Save to spreadsheet)]
    L --> J
    J --> M[Recalculate inventory from transactions]
    M --> I
```

## Flow Details

### 1. Sign In with Google OAuth

1. The customer selects the option to sign in with Google.
2. The application initiates Google OAuth with the minimum required scopes.
3. During the sign-in process, the UI displays a loading state and prevents duplicate sign-in requests.
4. If sign-in fails or is canceled:
   - The loading state is cleared.
   - A safe error message is displayed.
   - The customer can attempt to sign in again.
5. If sign-in succeeds:
   - The application stores the authentication state through Pinia.
   - The application proceeds to check for the spreadsheet.

### 2. Spreadsheet Check

1. The application checks whether the customer's workspace already has a shared spreadsheet used by the application.
2. The check must use stable workspace and spreadsheet IDs rather than relying solely on the file name or the currently signed-in user's account.
3. If the spreadsheet is found, its identifier is stored in the appropriate state and the customer is directed to the dashboard.
4. If the spreadsheet is not found, the application proceeds with spreadsheet creation.
5. If the check fails because of a permissions, network, or API issue, do not assume the spreadsheet does not exist. Display an error and provide a retry action.
6. Ensure the signed-in user is a workspace member and has the appropriate permissions before granting access to the data.

### 3. Spreadsheet Creation

1. The application creates a new spreadsheet for the customer.
2. The application initializes the required sheets, headers, and product data structures.
3. The process must be idempotent so that retries do not create duplicate spreadsheets.
4. After successful creation, the spreadsheet identifier is stored through Pinia and the flow continues to the dashboard.
5. If the process fails, display an error and provide a retry action without losing the sign-in session.
6. Only authorized roles may create a shared spreadsheet. The spreadsheet is then shared with workspace members according to their access rights.

### 4. Product CRUD

Customers can perform the following operations:

- Create: add a new product to the spreadsheet.
- Read: retrieve and display the product list from the spreadsheet.
- Update: update an existing product.
- Delete: delete a product after user confirmation.

Each operation must have `idle`, `loading`, `success`, and `error` states. After a mutation succeeds, the local state must be synchronized with the spreadsheet data without creating duplicate requests or allowing older responses to overwrite the latest data.

The product column schema will be defined during implementation based on business requirements. Each record must have a unique, stable identifier so updates and deletions do not depend solely on row positions.

### 5. Dashboard

Once the spreadsheet is ready, the customer is directed to the dashboard. The dashboard serves as the main page for monitoring inventory conditions and accessing all features.

The dashboard must display at least the following information:

- Total active products.
- Total current inventory.
- Products that are low in stock or out of stock.
- A summary of the latest incoming goods.
- A summary of the latest stock movements.
- Recent activity and the user who entered it.

The dashboard reads calculated data from the Pinia store. Dashboard components do not calculate inventory or call the Google Sheets API directly.

### 6. Inventory Management

The inventory page displays the current quantity for each product. Inventory must not be represented as a number that can be overwritten directly without a transaction trail. Every quantity change must be recorded as incoming goods, a stock movement, outgoing goods, or an auditable stock adjustment.

Available operations:

- Read: view current inventory and the change history for each product.
- Create: create a transaction that increases or decreases inventory.
- Update: correct a transaction through a correction mechanism that preserves the audit trail.
- Delete: cancel a transaction through a cancellation status or reversal rather than permanently deleting its history.

### 7. Incoming Goods

Incoming goods record an increase in inventory for a product. Each transaction must include at least:

- A unique transaction ID.
- A product ID.
- The incoming quantity.
- The transaction date and time.
- The ID or identity of the user who entered the transaction.
- An optional reference or note.
- The transaction status.
- Creation and update timestamps.

Incoming-goods transactions are append-only. Retried requests must use the same idempotency key to prevent a transaction from being recorded twice.

### 8. Stock Movements

Stock movements store every inventory change as a separate transaction. The minimum movement types are:

- `IN`: inventory increases, including incoming goods.
- `OUT`: inventory decreases, including outgoing goods.
- `ADJUSTMENT`: an inventory correction with a required reason.
- `TRANSFER`: an inventory transfer between locations if the application later supports more than one location.

For transfers between locations, the deduction from the source location and the addition to the destination location must use the same movement ID. If either side fails, the transaction must not be considered complete and must be reconcilable.

### 9. Inventory Calculation

Current inventory is a value calculated from the transaction ledger, not a primary data source that can be modified freely.

```text
current inventory = total IN - total OUT + total ADJUSTMENT
```

If there is an opening balance, record it as an initial `IN` or `ADJUSTMENT` transaction. Transactions with canceled, failed, or incomplete statuses must not be included in the calculation.

The calculated inventory value may be stored as a snapshot or cache to improve dashboard performance, but it must be possible to rebuild it from the transaction ledger at any time.

## Spreadsheet Structure

Use separate sheets to keep master data and the ledger separate:

```text
Products          # product master data
StockMovements    # ledger of all inventory changes
StockSnapshots    # current inventory cache, optional
AppMetadata       # schema version and spreadsheet configuration
```

`StockMovements` is the source of truth for inventory calculations. Do not use row numbers as data identifiers.

## Separation of Responsibilities

### The `api` Folder

All callers for Google OAuth, Google Drive, and Google Sheets are placed in the `api` folder. This layer is responsible for requests, response mapping, and error normalization. Components must not call endpoints directly.

Example module structure:

```text
src/api/
├── auth.api.ts
├── drive.api.ts
├── spreadsheet.api.ts
├── product.api.ts
└── stock.api.ts
```

### Pinia Stores

Pinia handles orchestration logic, state, loading, errors, and data synchronization.

```text
src/stores/
├── auth.ts
├── spreadsheet.ts
├── dashboard.ts
├── product.ts
└── stock.ts
```

- `auth`: customer session and authentication status.
- `spreadsheet`: spreadsheet checks, creation, and identifier.
- `dashboard`: summaries of products, inventory, and recent activity.
- `product`: product list and create, read, update, and delete operations.
- `stock`: incoming-goods transactions, stock movements, ledger, and inventory calculations.

### UI Components

Components handle presentation and user interaction only. Components are kept small and reusable, using shadcn-vue as the UI foundation, Tailwind CSS for styling, and Lucide Vue for icons.

Example component structure:

```text
src/components/
├── auth/
│   └── GoogleLoginButton.vue
├── dashboard/
│   ├── DashboardSummary.vue
│   ├── LowStockList.vue
│   └── RecentStockActivity.vue
├── product/
│   ├── ProductForm.vue
│   ├── ProductTable.vue
│   ├── ProductRow.vue
│   └── DeleteProductDialog.vue
└── stock/
    ├── StockTable.vue
    ├── StockMovementForm.vue
    ├── IncomingStockForm.vue
    └── StockHistory.vue
```

## State Flow

```text
unauthenticated
  → authenticating
  → authenticated
  → checking_spreadsheet
  → creating_spreadsheet (if not yet available)
  → spreadsheet_ready
  → loading_dashboard
  → ready
```

Every asynchronous state may end in `error`, then return to the relevant process through an explicit retry action.

## Race Condition Prevention

1. Prevent sign-in, spreadsheet checks, spreadsheet creation, and product mutations from running more than once concurrently.
2. Use request IDs or `AbortController` so older responses do not overwrite the latest state.
3. Apply idempotency or locking to spreadsheet creation.
4. Disable the submit button while the same request is still in progress.
5. Use record identifiers rather than array indexes or row numbers, which can change easily.
6. After a create, update, or delete operation, synchronize state deterministically through refetching or an optimistic update with rollback.

## Concurrent Use by Multiple Users

1. Each transaction has a unique ID, idempotency key, user ID, and consistent timestamp.
2. Store inventory changes as new transaction rows so entries from two users do not overwrite each other.
3. Do not use a read-modify-write pattern on a single inventory cell without a concurrency guard.
4. When changing product master data or transaction status, use revision or version checks. Reject the change if another user has already updated the data, and request the latest data.
5. Refetch or reconcile after a mutation succeeds so all users see the latest calculation results.
6. If an operation involves multiple writes, use a batch request or a backend with a locking mechanism. Do not mark the transaction as complete until all writes have succeeded.
7. Display conflicts explicitly to users; do not silently overwrite the latest data.
8. Preserve an audit trail for creation, correction, cancellation, and reversal operations.
9. All users in a workspace must read from and write to the same spreadsheet ID so inventory calculations use a shared ledger.
10. Store `createdBy`, `updatedBy`, `createdAt`, and `updatedAt` on mutable data for auditing purposes.

## Security

1. Request only the minimum OAuth scopes required by the application.
2. Do not store client secrets, access tokens, refresh tokens, or other credentials in source code, repositories, URLs, or logs.
3. Do not store persistent tokens in client storage without evaluating the security risks. Prefer secure session mechanisms.
4. All Google API and OAuth URLs must come from whitelisted constants rather than being hardcoded in components.
5. Do not display internal responses, tokens, stack traces, or sensitive details in UI error messages.
6. Validate product data before sending it, and validate the response again before adding it to state.
7. Implement roles and permissions to distinguish between users who may only view data, enter transactions, correct transactions, or manage the workspace.

## Completion Criteria

- Customers can sign in and sign out using Google OAuth.
- A failed sign-in can be retried without a forced page reload.
- An existing spreadsheet can be found consistently.
- A new spreadsheet is created only when one is not already available and is not duplicated during retries.
- Customers can create, read, update, and delete products.
- Customers can view inventory, record incoming goods, and create stock movements.
- The dashboard displays summaries of products, inventory, low-stock products, and recent activity.
- Product changes and inventory transactions are stored in and can be read back from the spreadsheet.
- Current inventory can be recalculated accurately from the transaction ledger.
- Concurrent input from different users does not overwrite other input or produce duplicate transactions.
- Loading, empty, success, and error states are available for every main process.
- No credentials or sensitive data are leaked into source code, client logs, or the UI.
- The flow is protected against duplicate requests and stale responses.
