# TechMarket Ecommerce

Full-stack ecommerce demonstration built with React, Vite, Tailwind CSS, Node.js, Express, and MySQL.

## Latest updates

- Added a clearly labelled **Demo Card - Testing Only** payment option.
- Added fixed test-card validation and an automatic fill button.
- Card number, expiry, and CVC stay only in the payment-page memory. They are not sent to the API, written to local storage, logged, or saved in MySQL.
- Added backend payment-method validation so raw card fields and unsupported methods are rejected.
- Demo Card is automatically disabled when `NODE_ENV=production`.
- Added Cash on Delivery as the non-card fallback.
- Added payment status (`paid` for the demo simulation, `pending` for Cash on Delivery).
- Improved mobile layouts for navigation, cart, shipping, payment, order review, and confirmation.
- Added 9 automated tests for demo-card formatting, validation, production protection, and sensitive-data rejection.

## Demo card values

Use these values only on the page labelled **Demo Card - Testing Only**:

| Field | Test value |
| --- | --- |
| Card number | `4242 4242 4242 4242` |
| Expiry | `12/34` |
| Security code | `123` |

This is a local simulation. It does not contact a bank or card network and no money is charged. Never enter a real card in this project.

## Requirements

- Node.js 20 LTS or 22 LTS
- npm
- MySQL 8+

## First-time setup

From the `Complete-Ecommerce` folder:

```bash
npm run install:all
cp ecommerce-backend/.env.example ecommerce-backend/.env
```

Open `ecommerce-backend/.env` and replace the database password and JWT secret. Keep:

```env
NODE_ENV=development
DEMO_PAYMENT_ENABLED=true
```

Create the database and sample data:

```bash
mysql -u root -p < ecommerce-backend/schema.sql
```

If the database was created with an older copy of the project, run this migration once instead:

```bash
mysql -u root -p tech_market < ecommerce-backend/migrations/001_demo_payment.sql
```

Do not run the migration after loading the updated `schema.sql`, because the new column will already exist.

## Run the application

Terminal 1 - backend:

```bash
npm run dev:backend
```

Terminal 2 - frontend:

```bash
npm run dev:frontend
```

Open `http://localhost:5173`.

## Test the demo payment

1. Add a product to the cart.
2. Open the cart and select **Proceed to Checkout**.
3. Complete the shipping form.
4. Choose **Demo Card - Testing Only**.
5. Select **Fill demo values automatically**, or enter the fixed values from the table above.
6. Continue to the order review and place the order.
7. Confirm that the order page shows `paid` and states that no money was charged.
8. Repeat with an incorrect number or CVC and confirm that the page blocks submission.
9. In browser developer tools, inspect the order request and confirm that it contains only `paymentMethod: { method: "Demo Card" }` with no card number, expiry, or CVC.

## Automated verification

```bash
npm run verify
```

This runs backend tests, frontend tests, ESLint, and a production frontend build.

## Responsive testing

In Chrome or Edge, open Developer Tools, turn on the device toolbar, and test at:

- 375 x 667 (mobile)
- 768 x 1024 (tablet)
- 1440 x 900 (desktop)

Capture screenshots of the product list, cart, demo payment form, and order confirmation at desktop and mobile widths for the Phase 2 presentation.

The `docs/TechMarket-Development-Reflection-Update.pdf` file contains ready-to-use reflection text, test cases, run commands, and a screenshot plan.

## Important limitation

Demo Card is suitable only for coursework and UI testing. A production shop must use a PCI-compliant hosted payment provider such as Stripe Checkout or PayPal Checkout. It must never process raw card details in this Express application.
# ecommerce
# ecommerce
