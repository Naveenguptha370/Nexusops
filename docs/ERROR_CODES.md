# API Error Codes

All NexusOps API errors return a structured JSON envelope:
```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable description",
    "details": null
  }
}
```

| HTTP Status | Code | Meaning |
|---|---|---|
| `400` | `BAD_REQUEST` | Invalid business operation (e.g., invalid attachment extension) |
| `401` | `UNAUTHORIZED` | Missing, expired, or revoked JWT token |
| `403` | `FORBIDDEN` | Authenticated user lacks required RBAC role |
| `404` | `NOT_FOUND` | Resource missing or outside user's organization |
| `409` | `CONFLICT` | Duplicate email, project code, label, or active timer |
| `422` | `VALIDATION_ERROR` | Pydantic request schema validation failure |
| `429` | `RATE_LIMIT_EXCEEDED` | Client exceeded sliding-window rate limit |
