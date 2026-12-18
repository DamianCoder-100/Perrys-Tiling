// BACK-END CODE FOR PERRY'S WEBSITE CONTACT FORM

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { body, validationResult } = require('express-validator');
const nodemailer = require('nodemailer');

const app = express();

// Global error handlers to capture silent crashes
process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
});
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception thrown:', error);
});

// ======================
// TRUST PROXY (for deployment)
// ======================
app.set('trust proxy', 1);

// ======================
// ENV VARIABLES
// ======================
const emailUser = process.env.SMTP_USER;
const emailPass = process.env.SMTP_PASS;
const receiverEmail = process.env.RECEIVER_EMAIL;
const PORT = process.env.PORT || 3000;

// ======================
// ENV VALIDATION (fail fast)
// ======================
if (
  !emailUser ||
  !emailPass ||
  !receiverEmail ||
  !process.env.SMTP_HOST ||
  !process.env.SMTP_PORT
) {
  console.error('❌ Missing required environment variables');
  process.exit(1);
}

// ======================
// 1. CORS CONFIGURATION
// ======================
const allowedOrigins = [
  'http://localhost:5500',
  'http://127.0.0.1:5500',
  'http://127.0.0.1:5501',
  'http://localhost:5501',
  'http://127.0.0.1:5502',
  'http://localhost:5502',
  process.env.FRONTEND_URL,
  'https://damiancoder-100.github.io'
].filter(Boolean);

app.use(
  cors({
    origin: function (origin, callback) {
      // Log incoming requests to debug live connection problems
      console.log(`🔌 Connection attempt from Origin: ${origin || 'Direct/No-Origin'}`);
      if (!origin) return callback(null, true);
      if (allowedOrigins.indexOf(origin) === -1) {
        console.warn(`⚠️ Blocked by CORS policy: ${origin}`);
        const msg = 'The CORS policy for this site does not allow access from the specified Origin.';
        return callback(new Error(msg), false);
      }
      return callback(null, true);
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
    optionsSuccessStatus: 200
  })
);

// ======================
// 2. SECURITY & PARSING MIDDLEWARE
// ======================
app.use(helmet());
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true }));

// ======================
// RATE LIMITER
// ======================
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10, // Increased slightly for development testing
  message: {
    success: false,
    message: 'Too many requests. Try again later.'
  }
});

// ======================
// SMTP TRANSPORTER
// ======================
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  secure: Number(process.env.SMTP_PORT) === 465,
  auth: {
    user: emailUser,
    pass: emailPass
  },
  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 10000
});

transporter.verify((error) => {
  if (error) {
    console.error('❌ SMTP connection failed:', error);
  } else {
    console.log('✅ SMTP server ready');
  }
});

// ======================
// HEALTH CHECK
// ======================
app.get('/health', (req, res) => {
  res.json({ success: true, message: 'Backend running' });
});

// ======================
// VALIDATION RULES
// ======================
const contactValidation = [
  body('name').trim().escape().notEmpty().withMessage('Name is required'),
  body('email').trim().normalizeEmail().isEmail().withMessage('Valid email required'),
  body('phone').trim().escape().notEmpty().withMessage('Phone is required'),
  body('service').trim().escape().notEmpty().withMessage('Service is required'),
  body('message')
    .trim()
    .escape()
    .isLength({ min: 10 })
    .withMessage('Message must be at least 10 characters')
];

// ======================
// CONTACT ROUTE
// ======================
app.post('/contact', limiter, contactValidation, async (req, res) => {
  console.log('🔥 CONTACT ROUTE HIT');

  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }

  const { name, email, phone, service, message } = req.body;

  try {
    await transporter.sendMail({
      from: `"Perry's Tiling" <${emailUser}>`,
      to: receiverEmail,
      replyTo: email,
      subject: `New Quote Request: ${service}`,
      html: `
        <h2>New Contact Form Submission</h2>
        <p><strong>Name:</strong> ${name}</p>
        <p><strong>Email:</strong> ${email}</p>
        <p><strong>Phone:</strong> ${phone}</p>
        <p><strong>Service:</strong> ${service}</p>
        <p><strong>Message:</strong></p>
        <p>${message.replace(/\n/g, '<br>')}</p>
      `
    });

    await transporter.sendMail({
      from: `"Perry's Tiling" <${emailUser}>`,
      to: email,
      subject: "Thanks for contacting Perry's Tiling!",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="padding: 0 0 15px 5px; margin-bottom: 25px;">
            <img 
              src="https://damiancoder-100.github.io/PerrysTilingJa/pictures/perry-logo2026.png"
              width="160"
              alt="Perry's Tiling Logo"
              style="display: block; margin: 0;"
            >
          </div>
          <p>Hi ${name},</p>
          <p>Thanks for reaching out about <strong>${service}</strong>.</p>
          <p>We will get back to you within 24 hours.</p>
          <p>Phone: (876) 817-3377</p>
          <br>
          <p>- Perry's Tiling Team</p>
        </div>
      `
    });

    return res.status(200).json({
      success: true,
      message: 'Message sent successfully'
    });

  } catch (err) {
    console.error('❌ Email error:', err);
    return res.status(500).json({
      success: false,
      message: 'Server error. Try again later.'
    });
  }
});

// Express 5 Safe Catch-all 404 Handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// ======================
// START SERVER (Explicit IPv4 loopback binding)
// ======================
app.listen(PORT, '127.0.0.1', () => {
  console.log(`🚀 Server listening at http://127.0.0.1:${PORT}`);
});