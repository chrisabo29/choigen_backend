class ComparisonHistory {
    constructor({
        id = null,
        user_id,
        product_rank_1,
        product_rank_2 = null,
        product_rank_3 = null,
        product_rank_4 = null,
        recommendation = null,
        created_at = null,

        // Các đối tượng liên kết (nếu được JOIN)
        user = null,
        product1 = null,
        product2 = null,
        product3 = null,
        product4 = null
    }) {
        this.id = id;
        this.user_id = user_id;
        this.product_rank_1 = product_rank_1;
        this.product_rank_2 = product_rank_2;
        this.product_rank_3 = product_rank_3;
        this.product_rank_4 = product_rank_4;
        this.recommendation = recommendation;
        this.created_at = created_at;

        this.user = user;
        this.product1 = product1;
        this.product2 = product2;
        this.product3 = product3;
        this.product4 = product4;
    }
}

module.exports = ComparisonHistory;