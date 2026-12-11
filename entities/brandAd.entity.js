class BrandAd {
    constructor({
        id = null,
        brand_id,
        image_url,
        placement,
        display_order = 0,
        status = true,
        created_at = null,
        updated_at = null,

        // Đối tượng liên kết (nếu được JOIN)
        brand = null
    }) {
        this.id = id;
        this.brand_id = brand_id;
        this.image_url = image_url;
        this.placement = placement;
        this.display_order = display_order;
        this.status = status;
        this.created_at = created_at;
        this.updated_at = updated_at;

        this.brand = brand;
    }
}

module.exports = BrandAd;