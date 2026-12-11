const { Router } = require('express');
const BrandAdController = require('../controllers/brandAd.controller');
const validate = require('../middlewares/validate.middleware');
const schemas = require('../validations/brandAd.validation');

const router = Router();
const pageRouter = Router();

router.get('/', validate({ query: schemas.publicQuery }), BrandAdController.list);
pageRouter.get('/', validate({ query: schemas.pageQuery }), BrandAdController.listForPage);

module.exports = router;
module.exports.pageRouter = pageRouter;
