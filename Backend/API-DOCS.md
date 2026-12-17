# POS System API Documentation

Base URL: `http://localhost:5000`

## Authentication

Semua endpoint (kecuali `/api/auth/register` dan `/api/auth/login`) memerlukan JWT token dalam header:

```
Authorization: Bearer <token>
```

---

## Auth Endpoints

### Register
**POST** `/api/auth/register`

Request Body:
```json
{
  "username": "john_doe",
  "email": "john@example.com",
  "password": "password123"
}
```

Response:
```json
{
  "message": "Registrasi berhasil"
}
```

### Login
**POST** `/api/auth/login`

Request Body:
```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

Response:
```json
{
  "message": "Login berhasil",
  "token": "jwt-token-here",
  "user": {
    "id": 1,
    "username": "john_doe",
    "email": "john@example.com"
  }
}
```

---

## Menu Endpoints

### Get All Menus
**GET** `/api/menu`

Response:
```json
{
  "menus": [
    {
      "id": 1,
      "name": "Nasi Goreng",
      "price": 25000,
      "category": "Food",
      "image": null,
      "user_id": 1,
      "created_at": "2024-01-01T10:00:00.000Z"
    }
  ]
}
```

### Get Menu by ID
**GET** `/api/menu/:id`

Response:
```json
{
  "menu": {
    "id": 1,
    "name": "Nasi Goreng",
    "price": 25000,
    "category": "Food",
    "image": null,
    "user_id": 1,
    "created_at": "2024-01-01T10:00:00.000Z"
  }
}
```

### Create Menu
**POST** `/api/menu`

Request Body:
```json
{
  "name": "Nasi Goreng",
  "price": 25000,
  "category": "Food",
  "image": "base64-encoded-image-or-url"
}
```

Response:
```json
{
  "message": "Menu berhasil ditambahkan"
}
```

### Update Menu
**PUT** `/api/menu/:id`

Request Body:
```json
{
  "name": "Nasi Goreng Special",
  "price": 30000,
  "category": "Food",
  "image": "base64-encoded-image-or-url"
}
```

Response:
```json
{
  "message": "Menu berhasil diupdate"
}
```

### Delete Menu
**DELETE** `/api/menu/:id`

Response:
```json
{
  "message": "Menu berhasil dihapus"
}
```

---

## Orders Endpoints

### Get All Orders
**GET** `/api/orders`

Response:
```json
{
  "orders": [
    {
      "id": 1,
      "customer_name": "Table 04 - Customer 4",
      "status": "diproses",
      "notes": "Less ice, with zero sugar",
      "user_id": 1,
      "created_at": "2024-01-01T10:00:00.000Z",
      "items": [
        {
          "id": 1,
          "order_id": 1,
          "menu_id": 1,
          "qty": 2,
          "name": "Nasi Goreng",
          "price": 25000,
          "category": "Food",
          "image": null
        }
      ],
      "total": 50000
    }
  ]
}
```

### Get Order by ID
**GET** `/api/orders/:id`

Response:
```json
{
  "order": {
    "id": 1,
    "customer_name": "Table 04 - Customer 4",
    "status": "diproses",
    "user_id": 1,
    "created_at": "2024-01-01T10:00:00.000Z",
    "items": [
      {
        "id": 1,
        "order_id": 1,
        "menu_id": 1,
        "qty": 2,
        "name": "Nasi Goreng",
        "price": 25000,
        "category": "Food",
        "image": null
      }
    ],
    "total": 50000
  }
}
```

### Create Order
**POST** `/api/orders`

Request Body:
```json
{
  "customer_name": "Table 04 - Customer 4",
  "notes": "Less ice, with zero sugar",
  "items": [
    {
      "menu_id": 1,
      "quantity": 2
    },
    {
      "menu_id": 3,
      "quantity": 1
    }
  ]
}
```

Response:
```json
{
  "message": "Order berhasil ditambahkan",
  "order_id": 1
}
```

### Update Order Status
**PATCH** `/api/orders/:id/status`

Request Body:
```json
{
  "status": "selesai"
}
```

Valid status values: `"diproses"` or `"selesai"`

Response:
```json
{
  "message": "Status order berhasil diupdate"
}
```

### Update Order (Full Edit)
**PUT** `/api/orders/:id`

Update customer name, notes, and items in an existing order.

Request Body:
```json
{
  "customer_name": "Table 05 - Customer 5",
  "notes": "Extra spicy, no onions",
  "items": [
    {
      "menu_id": 2,
      "quantity": 3
    },
    {
      "menu_id": 4,
      "quantity": 1
    }
  ]
}
```

Response:
```json
{
  "message": "Order berhasil diupdate"
}
```

### Delete Order
**DELETE** `/api/orders/:id`

Response:
```json
{
  "message": "Order berhasil dihapus"
}
```

---

## Users Endpoints

### Update Profile (Username & Email)
**PUT** `/api/users/profile`

Update `username` dan `email` dari table `users` berdasarkan `id` dari JWT token.

Request Body:
```json
{
  "username": "john_doe",
  "email": "john@example.com"
}
```

Response:
```json
{
  "message": "Profil berhasil diupdate",
  "user": {
    "id": 1,
    "username": "john_doe",
    "email": "john@example.com"
  }
}
```

Error: `409` jika email sudah dipakai akun lain.

### Update Password
**PUT** `/api/users/password`

Verify password lama dengan `bcrypt.compare`, lalu update password baru (hashed) di table `users` by Id.

Request Body:
```json
{
  "current_password": "password123",
  "new_password": "newpassword456"
}
```

Response:
```json
{
  "message": "Password berhasil diupdate"
}
```

Error: `401` jika password lama salah, `400` jika password baru kurang dari 6 karakter.

---

## Error Responses

All endpoints may return error responses in this format:

```json
{
  "message": "Error message here"
}
```

Common HTTP status codes:
- `200` - Success
- `201` - Created
- `400` - Bad Request (validation error)
- `401` - Unauthorized (no token or invalid token)
- `403` - Forbidden (valid token but no permission)
- `404` - Not Found
- `409` - Conflict (e.g., email already exists)
- `500` - Internal Server Error
