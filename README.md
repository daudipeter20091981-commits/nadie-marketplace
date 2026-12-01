# NADIE Marketplace prototype

Responsive static marketplace preview for Dar es Salaam, using sample sellers and products.

## Demo checkout

Checkout previews mobile-money choices (M-Pesa, Tigo Pesa, Airtel Money and HaloPesa), delivery-area estimates, order references and browser-local order history. It does not contact a payment provider, take payment, or book a courier. The customer name, phone number and delivery instructions are used only in the current form and are not sent or saved. Order history stores only a product summary and demo order details in the browser's local storage. Use test details only; never enter a PIN, OTP or payment password.

Seller delivery is shown as a cost to be agreed with the seller. NADIE courier prices are illustrative estimates and are not live quotes.

## Production integrations

Live orders need a trusted backend. Keep payment and courier credentials on the server, initiate and verify payment callbacks there, and create courier bookings only after the relevant order and payment checks. Provider onboarding, transaction fees, settlement, refunds, seller payouts and dispute handling still need to be agreed before launch.
