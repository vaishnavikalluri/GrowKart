# 🌍 GrowKart – Hybrid Local Marketplace Platform

GrowKart is a full-stack hybrid marketplace platform that enables local entrepreneurs to sell products and offer home-based services digitally through one unified system.

The platform supports both:

🛍 Product Merchants (Clothing, Homemade Food, Cosmetics, Handmade Works)  
🛠 Service Merchants (Repairs, Beauty, Cleaning, Health Caretaker)


GrowKart empowers small local businesses by giving them a digital presence, booking system, payment gateway, and analytics dashboard.

---

## 🚀 Problem Statement

Many local businesses lack:

- Digital storefront
- Online booking system
- Secure payment integration
- Inventory management
- Customer trust visibility

GrowKart provides a scalable digital ecosystem to bridge this gap.

---

## 🎯 Platform Objectives

- Build a hybrid marketplace (Products + Services)
- Provide merchant dashboards
- Implement trust-based verification system
- Enable secure online payments
- Support scalable multi-role architecture

---

# 👥 User Roles

## 1️⃣ Super Admin

- Approves or rejects merchants
- Reviews identity documents
- Verifies social proof links
- Manages categories
- Monitors platform analytics
- Tracks revenue and commissions

---

## 2️⃣ Merchant (Product / Service / Both)

During registration, merchant selects:

```
accountType: "productMerchant" | "serviceMerchant" 
```

Merchants can:

- Create business profile
- Upload identity documents
- Add products or services
- Manage orders/bookings
- Track earnings
- View analytics dashboard

---

## 3️⃣ Customer

Customers can:

- Browse products
- Book services
- Add to cart
- Schedule time slots
- Make secure payments
- Track orders/bookings
- Leave reviews and ratings

---

# 🔐 Merchant Verification System

Instead of heavy legal business registration, GrowKart uses a Trust-Based Verification Model.

## ✅ Mandatory Verification (Option 1) - Optional

- Phone OTP verification
- Email verification
- Government ID upload (Aadhaar / PAN / Driving License)
- Bank account details for payouts
- Business/shop image upload

Merchant Status:
```
"pending" | "approved" | "suspended"
```

Only approved merchants are visible to customers.

---

## 🌐 Social Proof Verification - Mandatory

Merchants can choose provide:

- Instagram business page
- WhatsApp business number
- Facebook page
- Google business profile

Admin reviews and verifies legitimacy.

---

## 🏷 Trust Badge System

To build customer confidence:

### 🟢 Verified Merchant
- Phone verified
- Email verified
- ID uploaded
- Approved by admin

### 🔵 Social Verified
- Social links verified by admin

### ⭐ Trusted Merchant
- 20+ successful orders
- 4+ rating average

Badges appear on merchant public profile.

---

# 🛍 PRODUCT MODULE

Supported Categories:

- Clothing
- Homemade Food / Bakery
- Cosmetics
- Handmade Crafts

### Features

- Product listing with images
- Category & subcategory system
- Price & discount management
- Inventory tracking
- Cart system
- Checkout process
- Order tracking
- Wishlist
- Reviews & ratings

---

# 🛠 SERVICE MODULE

Supported Categories:

- Repair Services
- Beauty at Home
- Cleaning Services
- Health Caretaker

### Features

- Service listing
- Pricing per service
- Time slot selection
- Booking calendar
- Booking status updates
- Service completion tracking
- Ratings & reviews

---

# 💳 Payment Integration

- Razorpay / Stripe
- Card / UPI / Net Banking
- Payment confirmation system
- Merchant earnings tracking
- Platform commission support

---

# 📊 Dashboard Features

## Merchant Dashboard

- Total sales
- Total bookings
- Revenue overview
- Order status management
- Booking calendar view
- Rating overview

## Admin Dashboard

- Total merchants
- Pending approvals
- Revenue analytics
- Commission tracking
- Platform statistics

---

# 🧱 Database Collections

- Users
- Merchants
- Products
- Services
- Orders
- Bookings
- Reviews
- Payments
- Cart
- Wishlist

---

# 🏗️ Tech Stack

## Frontend
- React.js vite
- Tailwind CSS
- Axios

## Backend
- Node.js
- Express.js
- MongoDB (Mongoose)
- JWT Authentication

## Storage
- Cloudinary (Image Uploads)

## Payments
- Razorpay / Stripe API

---

# 🔄 System Architecture

React Frontend  
↓  
Node.js + Express API  
↓  
MongoDB Database  
↓  
Cloudinary (Images)  
↓  
Payment Gateway  

---

# 🔄 Workflow Overview

## 🛍 Product Purchase Flow

1. Customer browses products  
2. Adds to cart  
3. Checkout & payment  
4. Merchant receives order  
5. Merchant updates order status  
6. Customer receives delivery  
7. Customer leaves review  

---

## 🛠 Service Booking Flow

1. Customer selects service  
2. Chooses date & time slot  
3. Makes payment  
4. Merchant accepts booking  
5. Service completed  
6. Customer leaves rating  

---

# 🔒 Security Features

- Role-based authentication
- JWT-based login system
- Password hashing (bcrypt)
- Identity verification system
- Merchant data isolation
- Admin moderation controls

---

# 🌟 Future Enhancements

- AI-based recommendation engine
- Real-time notifications (Socket.io)
- Subscription plans for merchants
- Wallet system
- Geo-location based search
- Mobile app (React Native)