# Issue 31 - Checkout and Cart Business Logic Assessment

## Scope

This assessment covers locally controlled testing of:

- Client-controlled product price values.
- Invalid and excessive cart quantities.
- Duplicate checkout requests.
- Persisted order totals and order status.
- Inventory updates and transaction rollback.
- Idempotency behavior.

Testing is performed only against the local application and disposable test database data.

## Test Environment

- User and product records are created per test.
- Test records are removed in `afterEach` or fixture cleanup.
- Product prices are fixed by the database and cart items are added through the cart service.
- Checkout and cart API routes are exercised through CSRF-protected Supertest agents.

## Scenarios

| Scenario | Expected outcome | Observed result |
|---|---|---|
| Submit a fake product price in the checkout request | The client price is ignored. The server must use the product price from the database. | Pass. Checkout recorded `30,000,000.00` per unit and `60,000,000.00` as the order total when the client sent `price: 1`. |
| Add a cart quantity of zero, negative, decimal, string, boolean, or null | The request is rejected without creating or changing a cart. | Pass. Existing cart and quantity tests reject invalid quantities and preserve persisted cart data. |
| Update a cart quantity to a value above available stock | The request is rejected and the existing item quantity remains unchanged. | Pass. The persisted quantity remains unchanged and the API returns HTTP 400. |
| Checkout one user with enough stock | Checkout succeeds, the order becomes `processing`, the total is calculated from database prices, and stock is reduced. | Pass. Persisted order and product records show the expected status and inventory changes. |
| Checkout two users for more quantity than available stock | The second user receives HTTP 400 and its cart remains `pending`; no stock is wrongly consumed. | Pass. The second order remains pending and inventory remains consistent. |
| Checkout a cart containing a later insufficient-stock item | No partial transaction changes are persisted. Earlier products remain at their original stock and the order remains `pending`. | Pass. The rollback test observed no stock or order status change. |
| Submit the same idempotency key twice with the same checkout body | Business logic executes once and both requests return the first persisted result. | Pass. Only one `processing` order is created and inventory is reduced once. |
| Submit the same idempotency key while processing | The duplicate request is rejected without executing checkout again. | Pass. Middleware tests return HTTP 409 while the original key is processing. |
| Submit the same idempotency key with a different body | The request is rejected and is not treated as the original request. | Pass. Middleware tests return HTTP 422 for a different request hash. |

## Main Findings

No reproducible business-rule violation was found.

The client-supplied price is not used. Cart quantities are validated, product stock is checked at both cart mutation and checkout, and checkout stock changes and order updates are part of one transaction.

The existing idempotency middleware also preserves duplicate checkout behavior. Duplicate processing requests do not execute checkout again, and completed requests return the previously persisted result.

## Regression Coverage

The assessment is covered by:

- [insufficientStock.test.ts](/home/tuanloc/Projects/PhoneShop-E-commerce/tests/checkOut_test/insufficientStock.test.ts)
- [transaction.test.ts](/home/tuanloc/Projects/PhoneShop-E-commerce/tests/checkOut_test/transaction.test.ts)
- [add_cart.test.ts](/home/tuanloc/Projects/PhoneShop-E-commerce/tests/cart_test/add_cart.test.ts)
- [updateAndDelete_cart.test.ts](/home/tuanloc/Projects/PhoneShop-E-commerce/tests/cart_test/updateAndDelete_cart.test.ts)
- [test_api.test.ts](/home/tuanloc/Projects/PhoneShop-E-commerce/tests/idempotent_test/test_api.test.ts)
- [test_duplicateKey.test.ts](/home/tuanloc/Projects/PhoneShop-E-commerce/tests/idempotent_test/test_duplicateKey.test.ts)

Shared fixture setup and cleanup are implemented in:

- [transaction.ts](/home/tuanloc/Projects/PhoneShop-E-commerce/tests/checkOut_test/helper/transaction.ts)
- [insufficientStock.ts](/home/tuanloc/Projects/PhoneShop-E-commerce/tests/checkOut_test/helper/insufficientStock.ts)

## Remaining Gap

The existing duplicate checkout test sends the same request twice sequentially. It does not send concurrent HTTP requests in the same moment.

Before closing Issue 31, add a concurrent duplicate checkout test that verifies:

- Exactly one checkout request wins the idempotency key.
- The other request receives HTTP 409 or the first persisted result.
- Exactly one order becomes `processing`.
- Inventory is reduced exactly once.
- The final persisted order total matches the database product prices.

## Validation

The cart, checkout, and idempotency test groups passed:

- 10 test files passed.
- 30 tests passed.
- `npm run typecheck` passed.
