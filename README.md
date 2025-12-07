
## Payment flow (Stripe)
1. When the user begins the paid flow, insert a row into payment_requests with status 'pending', amount, currency, application_id and tenant_id.
2. Create a Stripe Checkout Session server-side (using the service key) and include metadata: payment_request_id and application_id.
3. Return the Checkout session id to the frontend and redirect the user to Stripe Checkout.
4. Stripe handles card collection and, on success, calls the configured webhook endpoint.
5. The webhook verifies the event signature, loads the Checkout session and payment intent, and updates payment_requests to 'succeeded' with stripe_session_id and stripe_payment_intent.
6. The webhook then updates the related application row (e.g., application.paid = true, application.stage = 'paid' or add a payment note).
7. Store minimal Stripe identifiers (session id, payment intent id, amount received) and never store raw card data.
8. Use idempotency keys on creation and webhook handling to avoid double-processing.
9. Emit audit logs and optionally notify the user (email) when the payment is confirmed.
10. For retries/failures, keep payment_requests in 'failed' or 'requires_action' with instructions to reattempt.
