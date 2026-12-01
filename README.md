# NADIE Marketplace prototype

Responsive prototype for NADIE DAR ES MARKETPLACE in Dar es Salaam. It includes sample buyer checkout and a seller listing flow. Prototype records live only in the current browser.

## Seller demo

Use **Start selling** to add a sample shop and product. Listings appear in product search, can be added to the cart, and stay in this browser's local storage. Remove sample listings from the same Seller Studio dialog. This is a single-browser prototype: there are no real seller accounts, shared listings, or live orders yet.

## Demo checkout

Checkout previews mobile-money choices (M-Pesa, Tigo Pesa, Airtel Money and HaloPesa), delivery-area estimates, order references and browser-local order history. It does not contact a payment provider, take payment, or book a courier. The customer name, phone number and delivery instructions are used only in the current form and are not sent or saved. Order history stores only a product summary and demo order details in the browser's local storage. Use test details only; never enter a PIN, OTP or payment password.

Seller delivery is shown as a cost to be agreed with the seller. NADIE courier prices are illustrative estimates and are not live quotes.

## Production integrations

Live orders need a trusted backend. Keep payment and courier credentials on the server, initiate and verify payment callbacks there, and create courier bookings only after the relevant order and payment checks. Provider onboarding, transaction fees, settlement, refunds, seller payouts and dispute handling still need to be agreed before launch.

## Next prototype steps

1. Try the seller flow with made-up shop and product details, then search for the new listing.
2. Add the new listing to the cart and complete a demo order with test-only details.
3. Replace browser-local sample data with a marketplace backend only after the database tables and access rules are reviewed and approved.
4. Add a payment provider sandbox on a trusted server. Never put payment secrets in `app.js` or in the public website.
