const ComparisonHistoryService = require('../services/comparisonHistory.service');
const { success } = require('../utils/response');

class ComparisonHistoryController {
    static async create(req, res) {
        const data = await ComparisonHistoryService.create(req.user.id, req.validated.body);
        return success(res, 201, 'Đã lưu kết quả so sánh', data);
    }

    static async listMine(req, res) {
        const data = await ComparisonHistoryService.findPage(req.user.id, req.validated.query);
        return success(res, 200, 'Lấy lịch sử so sánh thành công', data);
    }

    static async get(req, res) {
        const { historyId } = req.validated.params;
        const data = await ComparisonHistoryService.findDetails(req.user.id, historyId);
        return success(res, 200, 'Lấy chi tiết lịch sử so sánh thành công', data);
    }

    static async remove(req, res) {
        const { historyId } = req.validated.params;
        await ComparisonHistoryService.delete(req.user.id, historyId);
        return success(res, 200, 'Đã xóa lịch sử so sánh');
    }
}

module.exports = ComparisonHistoryController;
