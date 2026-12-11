const { Router } = require('express');
const AuthController = require('../controllers/auth.controller');
const validate = require('../middlewares/validate.middleware');
const rateLimit = require('../middlewares/rate-limit.middleware');
const { authenticate, verifyOrigin } = require('../middlewares/auth.middleware');
const schemas = require('../validations/account.validation');

const router = Router();
const attemptsByIp = rateLimit('auth-ip', 100, 15 * 60);
const loginByEmail = rateLimit('login-email', 10, 15 * 60, req => req.validated.body.email);

router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
}, verifyOrigin);

router.post('/register', attemptsByIp, validate({ body: schemas.register }), AuthController.register);
router.post('/verify-email', attemptsByIp, validate({ body: schemas.verifyRegistration }), AuthController.verifyEmail);
router.post('/login', attemptsByIp, validate({ body: schemas.login }), loginByEmail, AuthController.login);
router.post('/logout', AuthController.logout);
router.get('/me', authenticate, AuthController.me);
router.post('/refresh-token', attemptsByIp, AuthController.refresh);
router.post('/forgot-password', attemptsByIp, validate({ body: schemas.forgotPassword }), AuthController.forgotPassword);
router.post('/verify-reset-otp', attemptsByIp, validate({ body: schemas.verifyOtp }), AuthController.verifyResetOtp);
router.post('/reset-password', attemptsByIp, validate({ body: schemas.resetPassword }), AuthController.resetPassword);

module.exports = router;
