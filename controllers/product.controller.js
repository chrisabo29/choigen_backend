const ProductService = require('../services/product.service');
const { success } = require('../utils/response');

class ProductController {
    static async list(req, res) {
        const data = await ProductService.findPage(req.validated.query);
        return success(res, 200, 'Lấy danh sách sản phẩm thành công', data);
    }

    static async search(req, res) {
        const data = await ProductService.search(req.validated.query);
        return success(res, 200, 'Tìm sản phẩm thành công', data);
    }

    static async listByBrand(req, res) {
        const data = await ProductService.findByBrand(req.validated.params.brandId, req.validated.query);
        return success(res, 200, 'Lấy danh sách sản phẩm theo thương hiệu thành công', data);
    }

    static async listTopSellingCategories(req, res) {
        const data = await ProductService.findTopSellingCategories();
        return success(res, 200, 'Lấy các nhóm sản phẩm bán chạy thành công', data);
    }

    static async getTopSellingProduct(req, res) {
        const data = await ProductService.findTopSellingProduct(req.validated.params.categoryName);
        return success(res, 200, 'Lấy sản phẩm bán chạy nhất trong nhóm thành công', data);
    }

    static async get(req, res) {
        const data = await ProductService.findDetails(req.validated.params.id);
        return success(res, 200, 'Lấy chi tiết sản phẩm thành công', data);
    }

    static async listRelated(req, res) {
        const data = await ProductService.findRelated(req.validated.params.id, req.validated.query);
        return success(res, 200, 'Lấy sản phẩm liên quan thành công', data);
    }
}

module.exports = ProductController;
