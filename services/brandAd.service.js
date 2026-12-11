const BrandAdModel = require('../models/brandAd.model');
const adPlacements = require('../config/ad-placements');
const { adInfo } = require('../utils/catalog-response');

class BrandAdService {
    static async findPage(filters) {
        const { items, total } = await BrandAdModel.findPage(filters);
        const { page, size } = filters;
        return {
            items: items.map(adInfo),
            pagination: { page, size, total, totalPages: Math.ceil(total / size) }
        };
    }

    static async findActive(filters) {
        return BrandAdService.findPage({ ...filters, status: true });
    }

    static async findActiveForPage(placement) {
        const ads = await BrandAdModel.findActiveForPage(placement, adPlacements[placement]);
        return ads.map(ad => {
            const { id, image_url, display_order, brand } = adInfo(ad);
            return { id, image_url, placement, display_order, brand };
        });
    }
}

module.exports = BrandAdService;
