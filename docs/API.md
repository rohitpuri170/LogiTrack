# LogiTrack API reference

Base URL: `http://localhost:8081` · Interactive docs: `http://localhost:8081/swagger-ui/index.html`

**Auth:** send `Authorization: Bearer <token>` (token from `POST /api/auth/login`).
**Errors** share one shape: `{ "timestamp", "status", "error", "message", "errors": { "field": "message" } }`
(`errors` only on validation failures). Status codes: 400 validation / invalid state change, 401 missing or
invalid/expired token or bad credentials, 403 role not allowed or account deactivated, 404 not found,
409 duplicate or conflicting data.
**Paging:** list endpoints take `page` (0-based), `size` (max 100), `sortBy`, `direction` (`asc|desc`) and return a
Spring `Page` (`content`, `totalElements`, `totalPages`, `number`, `size`, `first`, `last`, `numberOfElements`).
An unknown `sortBy` returns 400 with the allowed fields.

**Roles:** `ROLE_ADMIN`, `ROLE_CUSTOMER`, `ROLE_DELIVERY_AGENT`.

## Authentication
| Method | Path | Access | Notes |
|---|---|---|---|
| POST | `/api/auth/register` | public | `{fullName,email,password(8-72)}` → 201 `{message}`. Always creates a customer |
| POST | `/api/auth/login` | public | `{email,password}` → `{token,email,fullName,role}` |
| GET | `/api/auth/me` | any user | current user |
| PUT | `/api/auth/me` | any user | `{fullName}` |
| PUT | `/api/auth/password` | any user | `{currentPassword,newPassword}` |

## Public tracking
| GET | `/api/track/{trackingNumber}` | public | `{trackingNumber,status,origin,destination,estimatedDelivery,createdAt,events:[{status,timestamp}]}`. No names or notes |

## Shipments (`ADMIN`, `CUSTOMER`; customers only see their own)
| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/api/shipments` | admin, customer | filters: `q` (tracking/sender/receiver/origin/destination), `status`, `customerId`; sort: id, trackingNumber, senderName, receiverName, origin, destination, status, createdAt, estimatedDelivery |
| GET | `/api/shipments/{id}` | admin, customer | |
| GET | `/api/shipments/tracking/{trackingNumber}` | admin, customer | |
| GET | `/api/shipments/{id}/history` | admin, customer | `[{id,status,note,updatedBy,updatedAt}]`; `updatedBy` is null for customers |
| GET | `/api/shipments/search?senderName=` | admin, customer | paged |
| GET | `/api/shipments/search/{sender\|receiver}?name=` · `/search/{origin\|destination}?city=` | admin, customer | up to 200 rows |
| POST | `/api/shipments` | admin | `trackingNumber` optional (generated `LT-XXXXXXXXXX`); 409 if duplicate. Also `customerId, warehouseId, estimatedDelivery, weightKg, description` |
| PUT | `/api/shipments/{id}` | admin | full update; optional `status` follows the transition rules |
| PUT | `/api/shipments/{id}/status?status=&note=&warehouseId=` | admin | validated transition, writes history, notifies the customer |
| DELETE | `/api/shipments/{id}` | admin | 204; removes history and delivery |

**Shipment status flow:** `CREATED → PICKED_UP → IN_WAREHOUSE → OUT_FOR_DELIVERY → DELIVERED`; `OUT_FOR_DELIVERY → FAILED_DELIVERY → (OUT_FOR_DELIVERY | IN_WAREHOUSE)`; `CANCELLED` from any non-final state except `OUT_FOR_DELIVERY`. `DELIVERED` and `CANCELLED` are final.

## Deliveries (`ADMIN`; agents only their own)
| GET | `/api/deliveries` | admin, agent | filters `q,status,agentId` |
| GET | `/api/deliveries/{id}` | admin, agent | |
| POST | `/api/deliveries` | admin | `{shipmentId,agentId,notes}`; re-posting reassigns an unfinished delivery |
| PUT | `/api/deliveries/{id}/status` | admin, assigned agent | `{status: IN_PROGRESS\|COMPLETED\|FAILED, notes}`; drives the shipment to OUT_FOR_DELIVERY / DELIVERED / FAILED_DELIVERY |
| DELETE | `/api/deliveries/{id}` | admin | only while `ASSIGNED` |

## Admin resources (`ADMIN` only): standard CRUD (`GET` list+id, `POST`, `PUT`, `DELETE`)
- `/api/customers` — `{name,email,phone,company,address}`; list adds `shipmentCount`; delete blocked when shipments or a login exist
- `/api/agents` — `{name,email,phone,vehicle,active}`; deactivation blocked while deliveries are open
- `/api/warehouses` — `{name,city,address,capacity,active}`; list adds `shipmentCount`
- `/api/users` — `GET`, `GET /{id}`, `POST {fullName,email,password,role}`, `PUT /{id} {fullName,role,enabled}`, `PUT /{id}/password {newPassword}`. Users are deactivated, not deleted; you cannot deactivate/demote yourself or the last admin
- `GET /api/reports/summary` · `GET /api/reports/shipments.csv`

## Dashboard and notifications
| GET | `/api/dashboard/stats` | admin, customer | totals, `byStatus`, `recentShipments`, `monthlyActivity` (6 months); org-wide counts are admin-only (null otherwise) |
| GET | `/api/notifications` · `/unread-count` | any user | own notifications |
| PUT | `/api/notifications/{id}/read` · `/read-all` | any user | |
