# Guestora — Smart Hotel Dining & Guest Experience

An editable React JSX / Vite frontend prototype for a fictional Fort Portal hotel. It includes customer-facing QR menus, ordering, a staff workspace, concierge, payments and guest retention. No hosting or managed backend is configured.

## Run the project in VS Code

1. Extract the ZIP and open the `Guestora` folder in VS Code (the folder that contains `package.json`).
2. Install Node.js 20.19+ or 22.12+ if needed.
3. Open the VS Code terminal and run:

```bash
npm install
npm run dev
```

Open the local address printed in the terminal (normally `http://localhost:5173`). To make a production bundle run `npm run build`, then `npm run preview`.

## Try the complete demo

- Guest site: `http://localhost:5173/?table=08`
- Staff workspace: `http://localhost:5173/#staff`
- Open them in two tabs **in the same browser, profile and origin**. The app synchronises browser-local data via localStorage storage events. For a real cross-device system a backend is required.
- Browse the menu, pick a dish, select a side, set quantity and add to the cart. Confirm the order.
- In the staff workspace, choose **Kitchen orders** and advance Received → Confirmed → Preparing → Ready to serve → Served. The guest order page updates.
- Pay with a simulated digital method, or request cash / room charge and confirm it in the cashier workspace. Split payments are supported. No actual money is collected.
- Go to **My visit → End my visit**. Leave an optional rating and comment. A paid, served visit receives a unique 10% welcome-back code (30 days).
- Save the code, start another visit, apply it in Rewards, order and pay. The voucher is locally single-use.
- Try the concierge prompts, menu filters, offers, hotel information, and call-waiter requests.
- In staff → Tables & QR codes, specify the guest base URL, generate and download a table QR code. To scan on a phone use your computer's LAN IP (e.g. `http://192.168.1.10:5173/`) on the same network. Scans open the correct table, but data is **not** shared across devices.
- Use the staff role selector to preview manager, administrator, chef, waiter and cashier views. Manage dishes, availability, offers and hotel knowledge. Export a CSV report.

## Project structure

```text
Guestora/
├── index.html
├── package.json
├── vite.config.js
├── public/
│   ├── guestora.svg
│   └── images/           # Offline original food illustration fallbacks
├── src/
│   ├── main.jsx
│   ├── App.jsx             # Local state and demo business workflows
│   ├── components/
│   │   ├── UI.jsx
│   │   └── Concierge.jsx
│   ├── data/
│   │   ├── seed.js        # Sample hotel, food, offers
│   │   └── store.js       # Local data, calculations, analytics
│   ├── pages/
│   │   ├── Customer.jsx
│   │   └── Staff.jsx
│   └── styles/
│       ├── base.css
│       ├── customer.css
│       └── staff.css
└── README.md
```

## What is working vs. deferred

Working frontend demo: responsive customer and staff screens, searching/filtering, food details and modifiers, cart totals, percentage offers with schedules, order lifecycle, table QR generation, simulated checkout/split bills, service requests, receipts, farewell, vouchers, feedback, role previews, menu and campaign editing and local reports. The concierge is an English rule-based knowledge assistant, not a live generative AI. It avoids guaranteeing allergen safety. Proposed free drinks, birthdays, VIP and five-visit complimentary meals are displayed as future rewards; the actual demo reward is the 10% return voucher.

Deferred: real AI/RAG, multilingual support, backend/API/database, real-time cross-device synchronisation, real payment gateway/verification, staff login/permissions, secure sessions, production QR validation, multi-tenant hotel provisioning, loyalty identity, reward rules and marketing opt-in, staff performance data, subscription billing and hosting. No secret keys are needed. The demo stores sample data in the browser; it is not safe for production guest data or payment details. Do not use it to accept actual orders until the backend and operational controls are implemented.

Food photos use optional remote Unsplash image URLs; availability and exact subject are not verified. Local SVG illustrations are used if photos cannot load. Replace these with hotel-approved photographs before production. The font uses optional Google Fonts with local fallbacks.

## Reset demo data

In browser developer tools → Application → Local Storage, delete `guestora-demo-v1` and the `guestora-visit-*` keys; clear `guestora-cart-*` in Session Storage. Reload both tabs.

## Future backend integration

Keep the React components. Replace local store functions with an API layer, authenticate staff, validate table/session permissions, enforce authoritative menu pricing and vouchers on the server, use transaction-safe order and payment records and verified gateway webhooks, and implement hotel-specific access and privacy controls. Use a grounded hotel knowledge service for the assistant. No backend or deployment provider is chosen yet.

## Tests

Run `npm test` to check local price, promotion, payment and order-status logic.
