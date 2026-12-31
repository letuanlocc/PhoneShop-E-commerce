import { afterEach, beforeEach, describe, expect, test } from "vitest";
import Order from "../../models/Order.js";
import OrderItem from "../../models/OrderItem.js";
import { setupUpdateDeleteCartFixture } from "./helper/updateAndDelete_cart.js";
const quantityInvalid = [-1, 1.5, "abc", true, null];

const dataInvalid = [
   ...quantityInvalid.map((quantity) => ({
        method: "patch" as const,
        path: (productId: number) => `/api/cart/items/${productId}`,
        quantity,
    })),
]

describe("Test update and delete cart", () => {
    let fixture: Awaited<ReturnType<typeof setupUpdateDeleteCartFixture>>;

    beforeEach(async () => {
        fixture = await setupUpdateDeleteCartFixture();
    });

    afterEach(async () => {
        await fixture.cleanup();
    });

    test("Test update a product to an existing cart when the product is in stock and when stock is insufficent.", async () => {
        const { csrfAgent, token, userIdValid, productIdValid, orderIdValid } = fixture;

        const responseOk = await csrfAgent
            .patch(`/api/cart/items/${productIdValid}`)
            .set("Cookie", `token=${token}`)
            .send({
                productId: productIdValid,
                quantity: 2,
            });

        const findOrder = await Order.findOne({
            where: { user_id: userIdValid },
            include: [
                {
                    model: OrderItem,
                    attributes: ["quantity"],
                },
            ],
        });
        const items = findOrder?.OrderItems ?? [];

        expect(items[0]?.quantity).toBe(2);
        expect(findOrder!.total_amount).toBe("60000000.00");
        expect(responseOk.status).toBe(200);
        expect(responseOk.body.message).toBe("Đã cập nhật giỏ hàng");

        const responseFail = await csrfAgent
            .patch(`/api/cart/items/${productIdValid}`)
            .set("Cookie", `token=${token}`)
            .send({
                productId: productIdValid,
                quantity: 4,
            });

        const findOrderItem = await OrderItem.findOne({
            where: { order_id: orderIdValid, product_id: productIdValid },
        });
        expect(responseFail.status).toBe(400);
        expect(findOrderItem?.quantity).toBe(2); // unchanged
        expect(responseFail.body.error).toBe(
            "Số lượng sản phẩm đã chọn lớn hơn số lượng tồn kho"
        );
    });

    test("Test delete thread", async () => {
        const { csrfAgent, token, userIdValid, productIdValid } = fixture;

        const responseOk = await csrfAgent
            .delete(`/api/cart/items/${productIdValid}`)
            .set("Cookie", `token=${token}`)
            .send({
                productId: productIdValid,
                quantity: 0,
            });
        const find = await Order.findOne({
            where: { user_id: userIdValid },
        });
        expect(find).toBeNull();
        expect(responseOk.status).toBe(200);
        expect(responseOk.body.message).toBe("Đã xóa giỏ hàng");
    });

    test.each(dataInvalid)(
        "Test patch cart with quantity invalid: %j",
        async ({method, quantity, path}) => {
            const { csrfAgent, token, productIdValid ,orderIdValid} = fixture;

            const response = await csrfAgent[method](path(productIdValid))
                .set("Cookie", `token=${token}`)
                .set("Idempotency-Key", "test-key-123")
                .send({
                    productId: productIdValid,
                    quantity,
                });
            const orderItems= await OrderItem.findOne({ where: {order_id: orderIdValid } })
            const order = await Order.findByPk(orderIdValid);
            
            expect(response.status).toBe(400);
            expect(response.body.success).toBe(false);
            expect(orderItems).not.toBeNull();
            expect(orderItems!.quantity).toBe(1)
            expect(order!.total_amount).toBe("30000000.00");
        }
    );
});
