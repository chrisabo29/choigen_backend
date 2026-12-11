class Product {
    constructor({
        id = null,
        product_group,
        name,
        brand_id = null,
        description = null,
        price = null,
        sales_count = 0,
        image_url = null,
        product_url = null,
        created_at = null,
        updated_at = null,

        // Các đối tượng liên kết (nếu được JOIN)
        brand = null,
        productSpec = null,
        productRating = null
    }) {
        this.id = id;
        this.product_group = product_group;
        this.name = name;
        this.brand_id = brand_id;
        this.description = description;
        this.price = price;
        this.sales_count = sales_count;
        this.image_url = image_url;
        this.product_url = product_url;
        this.created_at = created_at;
        this.updated_at = updated_at;

        // Quan hệ với các Entity khác
        this.brand = brand;
        this.productSpec = productSpec;
        this.productRating = productRating;
    }
}

module.exports = Product;
