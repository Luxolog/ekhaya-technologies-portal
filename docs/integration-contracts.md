# Product Integration Contracts

These are proposed contracts, not deployed endpoints. Implement each endpoint inside its owning product only after a separate review.

## Authentication

Server-to-server requests use a product-specific credential stored only in portal server environment variables and rotated independently. Prefer signed requests with timestamp, nonce and narrow audience/scope. Reject expired timestamps, replayed nonces and incorrect audiences.

## Ekhaya Hub summary

Proposed endpoint: `GET /api/platform/owner-summary/v1`

Proposed response:
```json
{
  "product": "ekhaya-hub",
  "generatedAt": "ISO-8601 timestamp",
  "health": "healthy | degraded",
  "summary": {
    "merchantCount": 0,
    "publishedStoreCount": 0,
    "subscriptionCounts": {
      "active": 0,
      "trial": 0,
      "pastDue": 0
    }
  }
}
```

Only aggregate counts and operational status. No merchant personal details, store customer records, orders, payment methods or secrets.

## Price Checker summary

Proposed endpoint: `GET /api/platform/owner-summary/v1`

Proposed response:
```json
{
  "product": "ekhaya-price-checker",
  "generatedAt": "ISO-8601 timestamp",
  "health": "healthy | degraded",
  "summary": {
    "subscriberCount": 0,
    "activeSubscriptionCount": 0,
    "dailySearchCount": 0,
    "monthlySearchCount": 0,
    "remainingCreditTotal": 0
  }
}
```

Only aggregate counts. No seller personal details, search terms, supplier data or payment records.

## Common requirements

- Validate caller authentication and scope.
- Apply rate limits.
- Return no secrets or personal data.
- Include generated timestamp and schema version.
- Use structured error responses.
- Treat portal requests as read-only.
- Do not implement these endpoints by exposing Supabase service-role credentials to the portal.
