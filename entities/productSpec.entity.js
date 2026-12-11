class ProductSpec {
    constructor({
        id = null,
        product_id,
        specifications,
        created_at = null,
        updated_at = null,

        // Đối tượng liên kết (nếu được JOIN)
        product = null
    }) {
        this.id = id;
        this.product_id = product_id;
        this.specifications = specifications;
        this.created_at = created_at;
        this.updated_at = updated_at;

        this.product = product;
    }
}

module.exports = ProductSpec;