class Brand {
    constructor({
        id = null,
        name,
        shopee_url = null,
        is_advertiser = false,
        status = true,
        created_at = null,
        updated_at = null,
        products = [],
        brand_ads = []
    }) {
        this.id = id;
        this.name = name;
        this.shopee_url = shopee_url;
        this.is_advertiser = is_advertiser;
        this.status = status;
        this.created_at = created_at;
        this.updated_at = updated_at;

        // Các đối tượng liên kết (nếu được JOIN)
        this.products = products;
        this.brand_ads = brand_ads;
    }
}

module.exports = Brand;