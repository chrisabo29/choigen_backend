
require('dotenv').config({ quiet: true });

const express = require('express');
const cors = require('cors');

const db = require('./config/database');
const redisClient = require('./config/redis');
const { assertAuthConfig } = require('./config/auth');
const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');
const brandRoutes = require('./routes/brand.routes');
const productRoutes = require('./routes/product.routes');
const brandAdRoutes = require('./routes/brandAd.routes');
const comparisonRoutes = require('./routes/comparison.routes');
const recommendationRoutes = require('./routes/recommendation.routes');
const decisionRoutes = require('./routes/decision.routes');
const healthRoutes = require('./routes/health.routes');
const { notFound, errorHandler } = require('./middlewares/error.middleware');

const app = express();
const PORT = process.env.PORT || 5000;
const trustedProxies = process.env.TRUST_PROXY?.trim();
const frontendOrigin = process.env.FRONTEND_ORIGIN;

app.disable('x-powered-by');
if (trustedProxies) app.set('trust proxy', trustedProxies);
app.use((req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff');
    if (frontendOrigin) res.vary('Origin');
    return next();
});
app.use(cors({
    origin: (origin, callback) => callback(null, Boolean(frontendOrigin && origin === frontendOrigin)),
    credentials: true,
    exposedHeaders: ['Retry-After']
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/v1/health', healthRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/brands', brandRoutes);
app.use('/api/v1/products', productRoutes);
app.use('/api/v1/ads', brandAdRoutes);
app.use('/api/v1/brand-ads', brandAdRoutes.pageRouter);
app.use('/api/v1/comparisons', comparisonRoutes);
app.use('/api/v1/recommendations', recommendationRoutes);
app.use('/api/v1/decisions', decisionRoutes);
app.use(notFound);
app.use(errorHandler);

async function startServer() {
    try {
        assertAuthConfig();
        // Kiểm tra MySQL
        await db.query('SELECT 1');
        console.log('MySQL connected successfully!');

        // Kết nối Redis
        await redisClient.connect();

        console.log('All services connected successfully!');

        // Khởi động Express
        app.listen(PORT, "0.0.0.0", () => {
            console.log(`Server is running on port ${PORT}`);
        });

    } catch (error) {
        console.error('Server startup failed:', error.message);
        process.exit(1);
    }
}

if (require.main === module) startServer();

module.exports = app;
