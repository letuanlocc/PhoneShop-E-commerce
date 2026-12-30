import { Order } from "../../../models/index.js";
import { createIdorUsers } from "./users.js";

export async function setupOrdersFixture() {
    const { userB, tokenA, cleanupUsers } = await createIdorUsers("idorOrder");

    const processingOrderB = await Order.create({
        user_id: userB.id,
        status: "processing",
        total_amount: "1000000.00",
        receiver_name: "User B",
        phone: "0900000000",
        shipping_address: "123 Test Street",
    });

    const shippingOrderB = await Order.create({
        user_id: userB.id,
        status: "shipping",
        total_amount: "1000000.00",
        receiver_name: "User B",
        phone: "0900000000",
        shipping_address: "123 Test Street",
    });

    return {
        tokenA,
        processingOrderBId: processingOrderB.id,
        shippingOrderBId: shippingOrderB.id,
        cleanup: async () => {
            await Order.destroy({ where: { id: processingOrderB.id } });
            await Order.destroy({ where: { id: shippingOrderB.id } });
            await cleanupUsers();
        },
    };
}
