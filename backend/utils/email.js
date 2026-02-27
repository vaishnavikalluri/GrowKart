const nodemailer = require('nodemailer');

// Create transporter
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD
  }
});

// Send email
const sendEmail = async (options) => {
  const mailOptions = {
    from: `GrowKart <${process.env.EMAIL_USER}>`,
    to: options.email,
    subject: options.subject,
    html: options.html || options.message
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent: ', info.messageId);
    return info;
  } catch (error) {
    console.error('Error sending email:', error);
    throw error;
  }
};

// Email templates
const emailTemplates = {
  welcome: (name) => `
    <div style="font-family: Arial, sans-serif; padding: 20px;">
      <h2>Welcome to GrowKart!</h2>
      <p>Hi ${name},</p>
      <p>Thank you for joining GrowKart. We're excited to have you on board!</p>
      <p>Start exploring local products and services in your area.</p>
      <br>
      <p>Best regards,<br>The GrowKart Team</p>
    </div>
  `,
  
  merchantApproved: (name, businessName) => `
    <div style="font-family: Arial, sans-serif; padding: 20px;">
      <h2>Congratulations! Your Merchant Account is Approved</h2>
      <p>Hi ${name},</p>
      <p>Great news! Your merchant account for <strong>${businessName}</strong> has been approved.</p>
      <p>You can now start listing your products/services and reach thousands of customers.</p>
      <a href="${process.env.FRONTEND_URL}/merchant/dashboard" style="background-color: #4CAF50; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block; margin-top: 10px;">Go to Dashboard</a>
      <br><br>
      <p>Best regards,<br>The GrowKart Team</p>
    </div>
  `,
  
  merchantRejected: (name, reason) => `
    <div style="font-family: Arial, sans-serif; padding: 20px;">
      <h2>Merchant Account Application Status</h2>
      <p>Hi ${name},</p>
      <p>We regret to inform you that your merchant account application has been rejected.</p>
      <p><strong>Reason:</strong> ${reason}</p>
      <p>You can reapply after addressing the issues mentioned above.</p>
      <br>
      <p>Best regards,<br>The GrowKart Team</p>
    </div>
  `,
  
  orderPlaced: (name, orderNumber, totalAmount) => `
    <div style="font-family: Arial, sans-serif; padding: 20px;">
      <h2>Order Confirmed!</h2>
      <p>Hi ${name},</p>
      <p>Your order <strong>#${orderNumber}</strong> has been placed successfully.</p>
      <p><strong>Total Amount:</strong> ₹${totalAmount}</p>
      <p>You can track your order status in your account dashboard.</p>
      <a href="${process.env.FRONTEND_URL}/orders/${orderNumber}" style="background-color: #2196F3; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block; margin-top: 10px;">Track Order</a>
      <br><br>
      <p>Best regards,<br>The GrowKart Team</p>
    </div>
  `,
  
  bookingConfirmed: (name, bookingNumber, serviceName, bookingDate) => `
    <div style="font-family: Arial, sans-serif; padding: 20px;">
      <h2>Booking Confirmed!</h2>
      <p>Hi ${name},</p>
      <p>Your booking <strong>#${bookingNumber}</strong> for <strong>${serviceName}</strong> has been confirmed.</p>
      <p><strong>Date:</strong> ${bookingDate}</p>
      <p>The service provider will contact you shortly.</p>
      <a href="${process.env.FRONTEND_URL}/bookings/${bookingNumber}" style="background-color: #2196F3; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block; margin-top: 10px;">View Booking</a>
      <br><br>
      <p>Best regards,<br>The GrowKart Team</p>
    </div>
  `
};

module.exports = {
  sendEmail,
  emailTemplates
};
