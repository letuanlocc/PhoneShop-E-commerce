import Product from "../../models/Product.js";

export function createMockProduct(){
    const product = Product.build({
        name: "Test product",
        price: 100,
        stock: 1,
        category_id: null,
    })

    return product
}