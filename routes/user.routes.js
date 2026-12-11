const { Router } = require('express');
const UserController = require('../controllers/user.controller');
const AuthController = require('../controllers/auth.controller');
const validate = require('../middlewares/validate.middleware');
const rateLimit = require('../middlewares/rate-limit.middleware');
const { authenticate } = require('../middlewares/auth.middleware');
const schemas = require('../validations/account.validation');
const comparisonHistoryRoutes = require('./comparisonHistory.routes');

const router = Router();
const accountAttempts = rateLimit('account-sensitive', 10, 15 * 60, req => String(req.user.id));

router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
});

router.get('/me', authenticate, AuthController.me);
router.put('/me', authenticate, validate({ body: schemas.updateProfile }), UserController.updateMe);
router.put('/me/password', authenticate, accountAttempts, validate({ body: schemas.changePassword }), UserController.changePassword);
router.use(comparisonHistoryRoutes);

module.exports = router;
