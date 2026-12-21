# v4 regression checks

React build passed alongside 8 frontend tests and 5 backend test results including the parent suite. Local PostgreSQL checks returned 104 successful direct API responses. In a simulated DOM all 15 admin sections opened. The buyer used SAVE100, failed a simulated payment, retried on the same order and saw a paid order and empty cart. Duplicate signed test callbacks left stock deducted once. Other checks included missing credentials, gateway rejection with rollback, manual verification and tracking access.

Demo payment simulation and local gateway routes are excluded from the regular server. Live Cashfree, SMS delivery, real devices and production hosting were not tested. The following table is the previous v3 baseline.

# Local API verification

All 112 distinct HTTP method and path combinations mounted under /api returned a 2xx response in the local checks. The checks combined direct Express requests and the built React UI in a simulated DOM with PostgreSQL. Each row records one successful response. Provider calls used test doubles. Webhooks are server callbacks. The storefront uses the customer payment status route for reconciliation.

| Method | Path | HTTP |
|---|---|---|
| GET | `/api/customer/wishlist` | 200 |
| PUT | `/api/customer/wishlist` | 200 |
| DELETE | `/api/customer/wishlist/:id` | 200 |
| DELETE | `/api/cart/items` | 200 |
| POST | `/api/checkout/quote` | 200 |
| GET | `/api/admin/offers` | 200 |
| POST | `/api/admin/offers` | 201 |
| PUT | `/api/admin/offers/:id` | 200 |
| PUT | `/api/admin/orders/:id/tracking` | 200 |
| GET | `/api/admin/banners` | 200 |
| POST | `/api/admin/banners` | 201 |
| PUT | `/api/admin/banners/:id` | 200 |
| DELETE | `/api/admin/banners/:id` | 200 |
| PATCH | `/api/admin/banners/:id/status` | 200 |
| POST | `/api/admin/categories` | 201 |
| GET | `/api/admin/categories` | 200 |
| PUT | `/api/admin/categories/:id` | 200 |
| DELETE | `/api/admin/categories/:id` | 200 |
| POST | `/api/admin/categories/:id/image` | 200 |
| PUT | `/api/admin/categories/:id/order` | 200 |
| PATCH | `/api/admin/categories/:id/status` | 200 |
| POST | `/api/admin/coupons` | 201 |
| GET | `/api/admin/coupons` | 200 |
| PUT | `/api/admin/coupons/:id` | 200 |
| DELETE | `/api/admin/coupons/:id` | 200 |
| PATCH | `/api/admin/coupons/:id/status` | 200 |
| GET | `/api/admin/customers` | 200 |
| GET | `/api/admin/customers/:id` | 200 |
| PATCH | `/api/admin/customers/:id/status` | 200 |
| GET | `/api/admin/dashboard` | 200 |
| GET | `/api/admin/inventory` | 200 |
| GET | `/api/admin/inventory/low-stock` | 200 |
| GET | `/api/admin/inventory/out-of-stock` | 200 |
| PUT | `/api/admin/inventory/variants/:variantId/stock` | 200 |
| GET | `/api/admin/orders` | 200 |
| GET | `/api/admin/orders/:id` | 200 |
| PATCH | `/api/admin/orders/:id/cancel` | 200 |
| PATCH | `/api/admin/orders/:id/status` | 200 |
| POST | `/api/admin/payments/:paymentId/approve` | 200 |
| POST | `/api/admin/payments/:paymentId/reject` | 200 |
| GET | `/api/admin/payments/pending` | 200 |
| POST | `/api/admin/products` | 201 |
| GET | `/api/admin/products` | 200 |
| GET | `/api/admin/products/:id` | 200 |
| PUT | `/api/admin/products/:id` | 200 |
| DELETE | `/api/admin/products/:id` | 200 |
| POST | `/api/admin/products/:id/images` | 200 |
| DELETE | `/api/admin/products/:id/images/:imageId` | 200 |
| PUT | `/api/admin/products/:id/images/order` | 200 |
| PATCH | `/api/admin/products/:id/status` | 200 |
| POST | `/api/admin/products/:id/variants` | 201 |
| GET | `/api/admin/products/:id/variants` | 200 |
| GET | `/api/admin/referral-settings` | 200 |
| PUT | `/api/admin/referral-settings` | 200 |
| GET | `/api/admin/referrals` | 200 |
| PATCH | `/api/admin/referrals/:id/disable` | 200 |
| PATCH | `/api/admin/referrals/referral-rewards/:id/approve` | 200 |
| PATCH | `/api/admin/referrals/referral-rewards/:id/reject` | 200 |
| GET | `/api/admin/sms/campaigns` | 200 |
| POST | `/api/admin/sms/campaigns` | 201 |
| GET | `/api/admin/sms/campaigns/:id` | 200 |
| POST | `/api/admin/sms/campaigns/:id/send` | 200 |
| GET | `/api/admin/sms/recipients` | 200 |
| POST | `/api/admin/sms/test` | 200 |
| POST | `/api/admin/sms/webhooks/smslocal` | 200 |
| PUT | `/api/admin/variants/:variantId` | 200 |
| DELETE | `/api/admin/variants/:variantId` | 200 |
| PUT | `/api/auth/admin/change-password` | 200 |
| POST | `/api/auth/admin/login` | 200 |
| PUT | `/api/auth/customer/change-password` | 200 |
| POST | `/api/auth/customer/login` | 200 |
| GET | `/api/auth/customer/profile` | 200 |
| PUT | `/api/auth/customer/profile` | 200 |
| POST | `/api/auth/customer/register` | 201 |
| GET | `/api/cart` | 200 |
| DELETE | `/api/cart/coupon` | 200 |
| POST | `/api/cart/coupon/apply` | 200 |
| GET | `/api/cart/coupon/available` | 200 |
| POST | `/api/cart/items` | 201 |
| PUT | `/api/cart/items/:itemId` | 200 |
| DELETE | `/api/cart/items/:itemId` | 200 |
| GET | `/api/cashfree/orders/:orderId` | 200 |
| GET | `/api/cashfree/orders/:orderId/status` | 200 |
| POST | `/api/cashfree/webhook` | 200 |
| GET | `/api/categories` | 200 |
| GET | `/api/categories/:id` | 200 |
| GET | `/api/categories/:id/products` | 200 |
| GET | `/api/categories/slug/:slug` | 200 |
| GET | `/api/categories/slug/:slug/products` | 200 |
| POST | `/api/checkout` | 201 |
| GET | `/api/customer/addresses` | 200 |
| POST | `/api/customer/addresses` | 201 |
| PUT | `/api/customer/addresses/:id` | 200 |
| DELETE | `/api/customer/addresses/:id` | 200 |
| PATCH | `/api/customer/addresses/:id/default` | 200 |
| GET | `/api/customer/orders` | 200 |
| GET | `/api/customer/orders/:id` | 200 |
| PATCH | `/api/customer/orders/:id/cancel` | 200 |
| GET | `/api/customer/orders/:id/payment-status` | 200 |
| GET | `/api/customer/referral` | 200 |
| GET | `/api/health` | 200 |
| GET | `/api/home` | 200 |
| GET | `/api/offers` | 200 |
| POST | `/api/offers/apply` | 200 |
| GET | `/api/offers/eligibility` | 200 |
| POST | `/api/orders/:orderId/payment/resubmit` | 200 |
| POST | `/api/orders/:orderId/payment/submit` | 201 |
| GET | `/api/payment-settings` | 200 |
| GET | `/api/products` | 200 |
| GET | `/api/products/:id` | 200 |
| GET | `/api/products/slug/:slug` | 200 |
| GET | `/api/referrals/me` | 200 |

The sitemap returned 200 and the payment return redirect returned 302. All three image upload types were retrievable. The SMS callback rejected a missing credential with 401. A repeated simulated Cashfree callback left stock at three after two of five pieces sold. Manual UPI rejection, resubmission, approval and cancellation returned stock to five. No real payment or SMS was sent.

## Version 3 checks

The first nine rows cover the new routes. Customer order details now include courier_name, tracking_number and tracking_url. The wishlist PUT accepts an items array containing product_id and color. The DELETE path takes the product ID and requires the color query parameter. The offers PUT accepts a full offer including is_active. The tracking update requires courier_name and tracking_number. Each test ran on local PostgreSQL.

The React build and eight frontend unit tests passed. Four backend scenarios passed in tests/features.test.cjs, including authentication, separate customers, discounts, offer conflicts, tracking, and rejected non-HTTPS links. The simulated DOM runs exercised guest wishlist merge, quote recalculation, simulated payment, staff offer creation and tracking updates. The legacy API checks were repeated separately. Successful HTTP status codes alone do not verify every payload, failure mode or live provider.
