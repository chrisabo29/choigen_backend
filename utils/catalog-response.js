function brandInfo({ id, name, shopee_url, is_advertiser, status, created_at, updated_at }) {
    return {
        id, name, shopee_url,
        is_advertiser: Boolean(is_advertiser),
        status: Boolean(status),
        created_at, updated_at
    };
}

function adInfo({ id, brand_id, image_url, placement, display_order, status, created_at, updated_at, brand }) {
    return {
        id, brand_id, image_url, placement, display_order, status: Boolean(status), created_at, updated_at,
        brand: {
            id: brand.id,
            name: brand.name,
            is_advertiser: Boolean(brand.is_advertiser),
            shopee_url: brand.shopee_url,
            detail_url: `/api/v1/brands/${brand.id}`
        }
    };
}

module.exports = { brandInfo, adInfo };
