# GrowKart Backend Testing Suite

Complete backend testing script for all functionality including Admin, Merchant, and Customer features.

## Overview

This is a comprehensive Node.js testing script that tests all backend functionality:
- ✅ Authentication (Register, Login, JWT)
- ✅ Admin functionality (Dashboard, Merchant approval, User management)
- ✅ Merchant features (Profile, Products, Services, Orders)
- ✅ Customer features (Cart, Orders, Wishlist)
- ✅ Products & Services (CRUD operations)
- ✅ Bookings & Reviews
- ✅ Payments (Razorpay, Stripe, COD)

## How to Run

### Run All Tests
```bash
npm test
```

Or directly:
```bash
node tests/testRunner.js
```

### Prerequisites

1. **MongoDB**: Make sure MongoDB is running
2. **Environment Variables**: Have `.env` file configured with:
   - `MONGO_URI` - MongoDB connection string
   - `JWT_SECRET` - JWT secret key
   - Other required environment variables

## What Gets Tested

### 1. Authentication Tests
- User registration (Admin, Merchant, Customer)
- Password hashing and verification
- JWT token generation
- Profile updates
- Email uniqueness validation

### 2. Merchant Functionality
- Merchant profile creation
- Business information management
- Verification status workflow
- Merchant filtering and retrieval

### 3. Product Management
- Product creation with images and specifications
- Product listing with filters
- Search functionality
- Category filtering
- Price range filtering
- Stock management
- Product updates and deletion

### 4. Service Management
- Service creation
- Service availability management
- Category-based filtering
- Service updates

### 5. Cart Operations
- Add items to cart
- Update quantities
- Remove items
- Calculate totals
- Clear cart

### 6. Order Processing
- Order creation from cart
- Order status updates (pending → processing → shipped → delivered)
- Order cancellation
- Order history
- Merchant order management

### 7. Wishlist Features
- Add products to wishlist
- Remove items
- Clear wishlist

### 8. Booking System
- Service booking creation
- Booking status management
- Time slot handling
- Booking cancellation

### 9. Review System
- Product reviews
- Service reviews
- Rating calculations
- Review moderation
- Review updates

### 10. Payment Processing
- Order payments
- Booking payments
- Multiple payment methods (Razorpay, Stripe, COD)
- Payment status tracking
- Refund handling

### 11. Admin Features
- Dashboard statistics
- Merchant verification (approve/reject/suspend)
- User management by role
- Review moderation
- System-wide analytics

## Test Output

The script provides:
- ✓ Success indicators for passed tests
- ✗ Error indicators for failed tests
- Detailed statistics:
  - Total tests run
  - Passed count
  - Failed count
  - Success rate percentage
  - Execution duration

### Sample Output
```
==============================================================
AUTHENTICATION TESTS
==============================================================

Creating Admin User
✓ Admin user created
✓ Admin role is correct
✓ Admin email is correct

...

==============================================================
TEST RESULTS SUMMARY
==============================================================
Total Tests: 150
Passed: 150
Failed: 0
Duration: 5.24s
Success Rate: 100.00%

✓ ALL TESTS PASSED!
```

## Database Cleanup

The test script automatically:
1. Connects to the test database
2. Cleans up all collections before testing
3. Creates fresh test data
4. Closes connection after completion

**⚠️ WARNING**: This script will delete all data in the database it connects to. Make sure you're using a test database!

## Test Data

The script creates:
- 1 Admin user
- 1 Merchant user with profile
- 1 Customer user
- Multiple products
- Multiple services
- Cart with items
- Orders
- Bookings
- Reviews
- Payments

## Error Handling

If any test fails:
- The script continues with remaining tests
- All errors are collected and displayed at the end
- Exit code 1 is returned (useful for CI/CD)

## Development

To modify tests:
1. Open `tests/testRunner.js`
2. Find the relevant test section
3. Add your test cases using the `assert` helpers:
   - `assert.equals(actual, expected, message)`
   - `assert.notNull(value, message)`
   - `assert.isTrue(condition, message)`

## CI/CD Integration

This script can be integrated into CI/CD pipelines:
```yaml
# Example GitHub Actions
- name: Run Backend Tests
  run: npm test
```

Exit codes:
- `0` - All tests passed
- `1` - Some tests failed or error occurred

## Troubleshooting

### MongoDB Connection Error
```
Error: Database connection failed
```
**Solution**: Make sure MongoDB is running and `MONGO_URI` in `.env` is correct

### Tests Failing
- Check `.env` file has all required variables
- Ensure database is accessible
- Verify models are properly defined

### Port Conflicts
The test script doesn't start a server, so no port conflicts should occur.

## Notes

- Tests run sequentially, not in parallel
- Each test suite depends on data created by previous suites
- Database is cleaned before starting
- Takes approximately 5-10 seconds to complete
- No external dependencies beyond Node.js and MongoDB

## Support

For issues or questions, check:
1. Environment variables are set correctly
2. MongoDB is running and accessible
3. All models are properly defined
4. Required npm packages are installed

---

**Happy Testing! 🚀**
