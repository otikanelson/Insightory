const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const compression = require('compression');
const morgan = require('morgan');
const path = require('path');
const mongoose = require('mongoose');
const connectDB = require('./config/db');

// Load environment variables
dotenv.config();

// Connect to MongoDB with retry logic
let isDBConnected = false;

const connectWithRetry = async (retryCount = 0) => {
  try {
    await connectDB();
    console.log('✅ Initial MongoDB connection successful');
    isDBConnected = true;
  } catch (err) {
    console.error('⚠️  MongoDB connection failed');
    if (retryCount < 3) {
      const delay = Math.min(5000 * (retryCount + 1), 15000); // Exponential backoff: 5s, 10s, 15s
      console.log(`🔄 Retrying MongoDB connection in ${delay/1000}s... (attempt ${retryCount + 1}/3)`);
      setTimeout(() => connectWithRetry(retryCount + 1), delay);
    } else {
      console.error('❌ Failed to connect to MongoDB after 3 attempts');
      console.error('⚠️  Server will continue running but database operations will fail');
    }
  }
};

// Start connection process
connectWithRetry();

const app = express();

// Middleware - Allow all origins for mobile app
app.use(cors({
  origin: true, // Allow all origins (required for mobile apps)
  credentials: true
}));

// Enable gzip compression for faster responses
app.use(compression());

// Use appropriate logging for production
if (process.env.NODE_ENV === 'production') {
  app.use(morgan('combined'));
} else {
  app.use(morgan('dev'));
}

// Increase payload limits for image uploads
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Request logging middleware for debugging
app.use((req, res, next) => {
  console.log(`📨 ${req.method} ${req.path}`);
  console.log(`📍 Full URL: ${req.url}`);
  console.log(`🔍 Base URL: ${req.baseUrl}`);
  if ((req.method === 'POST' || req.method === 'PUT') && req.body) {
    console.log('Request body keys:', Object.keys(req.body));
  }
  next();
});

// Serve static files from uploads directory (for local development only)
// In production, Cloudinary handles all images
if (process.env.NODE_ENV !== 'production') {
  app.use('/uploads', express.static(path.join(__dirname, '../../uploads')));
}

// Health check route
app.get('/', (req, res) => {
  res.json({
    message: 'Rotara API is running...',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    version: '1.0.0',
    storage: process.env.CLOUDINARY_CLOUD_NAME ? 'Cloudinary (Production Ready)' : 'Local (Development Only)',
    cloudinary_configured: !!process.env.CLOUDINARY_CLOUD_NAME
  });
});

// API status endpoint
app.get('/api', (req, res) => {
  const dbState = mongoose.connection.readyState;
  const stateMap = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };
  
  res.json({
    message: 'InventiEase API',
    status: 'healthy',
    mongodb: {
      state: stateMap[dbState],
      connected: dbState === 1,
      uri_set: !!process.env.MONGO_URI
    },
    endpoints: {
      auth: '/api/auth',
      products: '/api/products',
      analytics: '/api/analytics',
      upload: '/api/upload',
      alerts: '/api/alerts',
      categories: '/api/categories'
    },
    timestamp: new Date().toISOString()
  });
});

// API Routes
console.log('📍 Mounting API routes...');
app.use('/api/auth', require('./routes/authRoutes'));
console.log('✅ Auth routes mounted at /api/auth');
app.use('/api/stores', require('./routes/storeRoutes'));
app.use('/api/upload', require('./routes/uploadRoutes'));
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/analytics', require('./routes/analyticsRoutes'));
app.use('/api/alerts', require('./routes/alertsRoutes'));
app.use('/api/categories', require('./routes/categoryRoutes'));
app.use('/api/activity', require('./routes/activityRoutes'));
console.log('✅ All API routes mounted');

// Lightweight health check for uptime monitoring (must be after other routes)
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// MongoDB connection test endpoint
app.get('/api/test-db', async (req, res) => {
  try {
    const dbState = mongoose.connection.readyState;
    const stateMap = {
      0: 'disconnected',
      1: 'connected',
      2: 'connecting',
      3: 'disconnecting'
    };

    if (dbState !== 1) {
      return res.json({
        success: false,
        mongoState: stateMap[dbState],
        message: 'MongoDB not connected',
        mongoUri: process.env.MONGO_URI ? 'Set (hidden)' : 'NOT SET'
      });
    }

    // Try to query the database
    const User = require('./models/User');
    const userCount = await User.countDocuments();

    res.json({
      success: true,
      mongoState: stateMap[dbState],
      message: 'MongoDB connected successfully',
      userCount,
      dbName: mongoose.connection.name,
      host: mongoose.connection.host
    });
  } catch (error) {
    res.json({
      success: false,
      error: error.message,
      mongoUri: process.env.MONGO_URI ? 'Set (hidden)' : 'NOT SET'
    });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: process.env.NODE_ENV === 'production' 
      ? 'Something went wrong!' 
      : err.message
  });
});

// 404 handler - catch all unmatched routes
app.use((req, res) => {
  console.log(`❌ 404 - Route not found: ${req.method} ${req.path}`);
  console.log(`❌ Full URL: ${req.url}`);
  console.log(`❌ Base URL: ${req.baseUrl}`);
  res.status(404).json({
    success: false,
    message: 'Route not found',
    debug: {
      method: req.method,
      path: req.path,
      url: req.url
    }
  });
});

const PORT = process.env.PORT || 8000;

// Create HTTP server for WebSocket integration
const http = require('http');
const server = http.createServer(app);

// Initialize WebSocket
const { initializeWebSocket } = require('./services/websocketService');
initializeWebSocket(server);

// Prediction warm-up.
//
// This used to run on every start and again every 5 minutes: it recalculated forecasts for 50
// products at once, across every shop. With real sales history (and USE_TENSORFLOW=true, which trains
// a model per product) that kept the server busy for minutes at a time, so ordinary requests like
// /api/alerts timed out. Forecasts are already updated after each sale and worked out when a
// product's analytics are opened, so the warm-up is now off unless you ask for it:
//
//   PREDICTION_WARMUP=true   in backend/.env
//
// When it is on, it runs one product at a time, gives other requests a turn between products,
// and repeats every 6 hours instead of every 5 minutes.
const WARMUP_ON = process.env.PREDICTION_WARMUP === 'true';
const WARMUP_EVERY = 6 * 60 * 60 * 1000;
let warmupRunning = false;

const warmupCache = async () => {
  if (!isDBConnected || warmupRunning) return;
  warmupRunning = true;
  const started = Date.now();
  try {
    const { savePredictionToDatabase } = require('./services/predicitveAnalytics');
    const Product = require('./models/Product');
    const products = await Product.find({}, '_id').sort({ updatedAt: -1 }).limit(50).lean();
    let done = 0;
    for (const p of products) {
      await savePredictionToDatabase(p._id).catch(() => null);
      done++;
      // Let waiting requests run before the next product.
      await new Promise((resolve) => setImmediate(resolve));
    }
    console.log(`Prediction warm-up: ${done} products in ${Math.round((Date.now() - started) / 1000)}s`);
  } catch (error) {
    console.error('Prediction warm-up failed:', error.message);
  } finally {
    warmupRunning = false;
  }
};

server.listen(PORT, async () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`Storage: ${process.env.CLOUDINARY_CLOUD_NAME ? 'Cloudinary (Production Ready)' : 'Local (Development Only)'}`);
  console.log(`Cloudinary Status: ${process.env.CLOUDINARY_CLOUD_NAME ? '✅ Configured' : '❌ Not Configured'}`);
  console.log(`WebSocket: ✅ Enabled (Real-time predictions active)`);
  
  if (!WARMUP_ON) {
    console.log('Prediction warm-up: off (set PREDICTION_WARMUP=true in .env to turn it on)');
  } else {
    // Wait for the database, then warm up once and every 6 hours after that.
    const waitForDB = setInterval(() => {
      if (isDBConnected) {
        clearInterval(waitForDB);
        warmupCache().then(() => setInterval(warmupCache, WARMUP_EVERY));
      }
    }, 1000);
    setTimeout(() => clearInterval(waitForDB), 60000);
  }
});