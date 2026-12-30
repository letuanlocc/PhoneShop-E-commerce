import { Order, OrderItem, Product } from "../../../models/index.js";
import { createIdorUsers } from "./users.js";

export async function setupCartFixture() {
    const { userB, tokenA, suffix, cleanupUsers } = await createIdorUsers("idorCart");

    const productB = await Product.create({
        name: `IdorCartProduct_${suffix.slice(0, 10)}`,
        slug: `idor-cart-product-${suffix}`,
        price: "1000000.00",
        stock: 5,
        category_id: null,
    });

    const cartOrderB = await Order.create({
        user_id: userB.id,
        status: "cart",
        total_amount: "1000000.00",
    });

    await OrderItem.create({
        order_id: cartOrderB.id,
        product_id: productB.id,
        quantity: 1,
        price_at_that_time: "1000000.00",
    });

    return {
        tokenA,
        productBId: productB.id,
        cleanup: async () => {
            await OrderItem.destroy({ where: { order_id: cartOrderB.id } });
            await Order.destroy({ where: { id: cartOrderB.id } });
            await Product.destroy({ where: { id: productB.id } });
            await cleanupUsers();
        },
    };
}
