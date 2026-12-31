import { afterEach, beforeEach, describe, expect, test } from "vitest";
import Order from "../../models/Order.js";
import OrderItem from "../../models/OrderItem.js";
import { setupAddCartFixture } from "./helper/add_cart.js";

const quantityInvalid = [0, -1, 1.5, "abc", true, null];

const dataInvalid = [
   ...quantityInvalid.map((quantity) => ({
        method: "post" as const,
        path: "/api/cart/items",
        quantity,
    })),
]

describe("Test add cart", () => {
    let fixture: Awaited<ReturnType<typeof setupAddCartFixture>>;

    beforeEach(async () => {
        fixture = await setupAddCartFixture();
    });

    afterEach(async () => {
        await fixture.cleanup();
    });

    test("Test cart if enough quantity and not enough", async () => {
        const { csrfAgent, token, userIdValid, productIdValid } = fixture;

        const responseOk = await csrfAgent
            .post("/api/cart/items")
            .set("Cookie", `token=${token}`)
            .set("Idempotency-Key", "test-key-123")
            .send({
                productId: productIdValid,
                quantity: 1,
            });
        const find = await Order.findOne({
            where: { user_id: userIdValid },
            include: [
                {
                    model: OrderItem,
                    attributes: ["quantity"],
                },
            ],
        });
        const items = find?.OrderItems ?? [];

        expect(items).toHaveLength(1);
        expect(find!.total_amount).toBe("30000000.00");
        expect(items[0]?.quantity).toBe(1);
        expect(responseOk.status).toBe(201);

        const responseFail = await csrfAgent
            .post("/api/cart/items")
            .set("Cookie", `token=${token}`)
            .set("Idempotency-Key", "test-key-456")
            .send({
                productId: productIdValid,
                quantity: 2,
            });
        const findOrderItem = await OrderItem.findOne({
            where: { product_id: productIdValid },
        });
        expect(findOrderItem?.quantity).toBe(1); // unchanged
        expect(responseFail.body.error).toBe(
            "Số lượng sản phẩm đã chọn lớn hơn số lượng tồn kho"
        );
        expect(responseFail.status).toBe(400);
    });

    test.each(dataInvalid)(
        "Test add cart with quantity invalid: %j",
        async ({method, quantity, path}) => {
            const { csrfAgent, token, userIdValid, productIdValid } = fixture;

            const response = await csrfAgent[method](path)
                .set("Cookie", `token=${token}`)
                .set("Idempotency-Key", "test-key-123")
                .send({
                    productId: productIdValid,
                    quantity,
                });
            expect(response.status).toBe(400);
            expect(response.body.success).toBe(false);
            expect(
                await Order.findOne({ where: { user_id: userIdValid } })
            ).toBeNull();
        }
    );
});
