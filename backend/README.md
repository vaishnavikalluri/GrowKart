# GrowKart Backend API

Backend API for GrowKart - A Hybrid Local Marketplace Platform that enables local entrepreneurs to sell products and offer home-based services digitally.

## 🚀 Features

- **User Authentication & Authorization** (JWT-based)
- **Role-Based Access Control** (Customer, Merchant, Admin)
- **Merchant Verification System** (Trust-based verification)
- **Product & Service Management**
- **Order & Booking System**
- **Payment Integration** (Razorpay/Stripe)
- **Review & Rating System**
- **Cart & Wishlist**
- **Admin Dashboard**
- **Image Upload** (Cloudinary)
- **Email Notifications**

## 📋 Prerequisites

- Node.js (v14 or higher)
- MongoDB (Local or Atlas)
- Cloudinary Account
- Razorpay/Stripe Account (for payments)
- Gmail Account (for email notifications)

## ⚙️ Installation

1. **Clone the repository**
   ```bash
   cd backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   
   Create a `.env` file in the backend directory and copy the contents from `.env.example`:
   ```bash
   cp .env.example .env
   ```

4. **Configure Environment Variables**
   
   Update the `.env` file with your credentials:

   ```env
   # Server
   PORT=5000
   NODE_ENV=development

   # Database
   MONGO_URI=your_mongodb_connection_string

   # JWT
   JWT_SECRET=your_secret_key
   JWT_EXPIRE=7d

   # Cloudinary
   CLOUDINARY_CLOUD_NAME=your_cloud_name
   CLOUDINARY_API_KEY=your_api_key
   CLOUDINARY_API_SECRET=your_api_secret

   # Razorpay
   RAZORPAY_KEY_ID=your_razorpay_key_id
   RAZORPAY_KEY_SECRET=your_razorpay_key_secret

   # Email (Gmail)
   EMAIL_HOST=smtp.gmail.com
   EMAIL_PORT=587
   EMAIL_USER=your_email@gmail.com
   EMAIL_PASSWORD=your_app_password

   # Frontend URL
   FRONTEND_URL=http://localhost:5173

   # Platform Commission
   PLATFORM_COMMISSION=10
   ```

5. **Start the server**

   Development mode:
   ```bash
   npm run dev
   ```

   Production mode:
   ```bash
   npm start
   ```

## 📁 Project Structure

```
backend/
├── config/
│   └── db.js                 # Database configuration
├── controllers/             # Request handlers
│   ├── adminController.js
│   ├── authController.js
│   ├── bookingController.js
│   ├── cartController.js
│   ├── merchantController.js
│   ├── orderController.js
│   ├── paymentController.js
│   ├── productController.js
│   ├── reviewController.js
│   ├── serviceController.js
│   └── wishlistController.js
├── middleware/              # Custom middleware
│   ├── auth.js             # Authentication & authorization
│   ├── errorHandler.js     # Global error handler
│   ├── upload.js           # File upload (Multer)
│   └── validate.js         # Input validation
├── models/                  # Database schemas
│   ├── Booking.js
│   ├── Cart.js
│   ├── Merchant.js
│   ├── Order.js
│   ├── Payment.js
│   ├── Product.js
│   ├── Review.js
│   ├── Service.js
│   ├── User.js
│   └── Wishlist.js
├── routes/                  # API routes
│   ├── adminRoutes.js
│   ├── authRoutes.js
│   ├── bookingRoutes.js
│   ├── cartRoutes.js
│   ├── merchantRoutes.js
│   ├── orderRoutes.js
│   ├── paymentRoutes.js
│   ├── productRoutes.js
│   ├── reviewRoutes.js
│   ├── serviceRoutes.js
│   └── wishlistRoutes.js
├── utils/                   # Utility functions
│   ├── cloudinary.js       # Image upload
│   ├── email.js            # Email sending
│   ├── razorpay.js         # Payment gateway
│   └── stripe.js           # Alternative payment
├── .env.example            # Environment variables template
├── .gitignore
├── package.json
├── README.md
└── server.js               # Entry point
```

## 🔌 API Endpoints

### Authentication
- `POST /api/auth/register` - Register user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/update-profile` - Update profile
- `PUT /api/auth/update-password` - Update password
- `GET /api/auth/logout` - Logout user

### Merchants
- `GET /api/merchants` - Get all approved merchants
- `GET /api/merchants/:id` - Get merchant by ID
- `GET /api/merchants/profile/me` - Get merchant profile (auth)
- `PUT /api/merchants/profile/update` - Update merchant profile
- `POST /api/merchants/upload-business-image` - Upload business image
- `POST /api/merchants/upload-documents` - Upload verification documents
- `GET /api/merchants/dashboard/stats` - Get merchant dashboard stats

### Products
- `GET /api/products` - Get all products
- `GET /api/products/:id` - Get product by ID
- `POST /api/products` - Create product (merchant)
- `PUT /api/products/:id` - Update product (merchant)
- `DELETE /api/products/:id` - Delete product (merchant)
- `GET /api/products/merchant/my-products` - Get merchant's products

### Services
- `GET /api/services` - Get all services
- `GET /api/services/:id` - Get service by ID
- `GET /api/services/:id/available-slots` - Get available time slots
- `POST /api/services` - Create service (merchant)
- `PUT /api/services/:id` - Update service (merchant)
- `DELETE /api/services/:id` - Delete service (merchant)
- `GET /api/services/merchant/my-services` - Get merchant's services

### Orders
- `POST /api/orders` - Create order (customer)
- `GET /api/orders/my-orders` - Get customer orders
- `GET /api/orders/:id` - Get order by ID
- `GET /api/orders/merchant/all` - Get merchant orders
- `PUT /api/orders/:id/status` - Update order status (merchant)
- `PUT /api/orders/:id/cancel` - Cancel order

### Bookings
- `POST /api/bookings` - Create booking (customer)
- `GET /api/bookings/my-bookings` - Get customer bookings
- `GET /api/bookings/:id` - Get booking by ID
- `GET /api/bookings/merchant/all` - Get merchant bookings
- `PUT /api/bookings/:id/status` - Update booking status (merchant)
- `PUT /api/bookings/:id/cancel` - Cancel booking

### Payments
- `POST /api/payments/create-order` - Create payment order
- `POST /api/payments/verify` - Verify payment
- `POST /api/payments/failure` - Handle payment failure
- `GET /api/payments/my-payments` - Get customer payments
- `GET /api/payments/:id` - Get payment by ID
- `POST /api/payments/:id/refund` - Initiate refund (admin)

### Reviews
- `POST /api/reviews` - Create review (customer)
- `GET /api/reviews/product/:productId` - Get product reviews
- `GET /api/reviews/service/:serviceId` - Get service reviews
- `GET /api/reviews/merchant/:merchantId` - Get merchant reviews
- `POST /api/reviews/:id/helpful` - Mark review as helpful
- `POST /api/reviews/:id/respond` - Merchant response to review
- `POST /api/reviews/:id/report` - Report review

### Cart
- `GET /api/cart` - Get cart (customer)
- `POST /api/cart/add` - Add item to cart
- `PUT /api/cart/update/:productId` - Update cart item
- `DELETE /api/cart/remove/:productId` - Remove item from cart
- `DELETE /api/cart/clear` - Clear cart

### Wishlist
- `GET /api/wishlist` - Get wishlist (customer)
- `POST /api/wishlist/add-product/:productId` - Add product to wishlist
- `POST /api/wishlist/add-service/:serviceId` - Add service to wishlist
- `DELETE /api/wishlist/remove-product/:productId` - Remove product
- `DELETE /api/wishlist/remove-service/:serviceId` - Remove service
- `DELETE /api/wishlist/clear` - Clear wishlist

### Admin
- `GET /api/admin/stats` - Get dashboard stats
- `GET /api/admin/merchants/pending` - Get pending merchants
- `PUT /api/admin/merchants/:id/approve` - Approve merchant
- `PUT /api/admin/merchants/:id/reject` - Reject merchant
- `PUT /api/admin/merchants/:id/suspend` - Suspend merchant
- `PUT /api/admin/merchants/:id/verify-social` - Verify social proof
- `GET /api/admin/users` - Get all users
- `GET /api/admin/reviews` - Get all reviews
- `PUT /api/admin/reviews/:id/moderate` - Moderate review

## 🔐 Authentication

The API uses JWT (JSON Web Tokens) for authentication. Include the token in the Authorization header:

```
Authorization: Bearer <your_jwt_token>
```

## 🛡️ Security Features

- Helmet.js for security headers
- Rate limiting (100 requests per 15 minutes)
- MongoDB injection prevention
- Input validation
- Password hashing (bcrypt)
- JWT token authentication
- Role-based authorization
- CORS configuration

## 🧪 Testing

You can test the API using tools like:
- Postman
- Insomnia
- Thunder Client (VS Code extension)

Import the API endpoints and start testing!

## 📝 Notes

1. **Email Setup**: For Gmail, you need to create an "App Password" if 2FA is enabled
2. **Cloudinary**: Create a free account at cloudinary.com
3. **Razorpay**: Get test credentials from razorpay.com
4. **MongoDB**: You can use MongoDB Atlas for cloud database

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## 📄 License

MIT License

## 👨‍💻 Support

For support, email support@growkart.com or create an issue in the repository.

---

**Built with ❤️ for local entrepreneurs**
