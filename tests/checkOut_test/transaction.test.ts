import { afterEach, beforeEach, describe, expect, test } from "vitest";
import Product from "../../models/Product.js";
import Order from "../../models/Order.js";
import OrderItem from "../../models/OrderItem.js";
import { setupCheckoutTransactionFixture } from "./helper/transaction.js";

let fixture: Awaited<ReturnType<typeof setupCheckoutTransactionFixture>>;

describe("Test checkout transaction", () => {
    beforeEach(async () => {
        fixture = await setupCheckoutTransactionFixture();
    });

    afterEach(async () => {
        await fixture.cleanup();
    });

    test("Rollback checkout when the second product is insufficient", async () => {
        const { csrfAgent, token, dataAddress, orderIdValid, productIdValid, bonusProductIdValid } = fixture;

        const response = await csrfAgent
            .post("/api/orders")
            .set("Cookie", `token=${token}`)
            .set("Idempotency-Key", "test-key-123")
            .send(dataAddress);

        expect(response.status).toBe(400);
        expect(response.body.error).toBe("testviCartBonus không đủ tồn kho");

        const order = await Order.findByPk(orderIdValid);
        expect(order!.status).toBe("pending");

        const firstProduct = await Product.findByPk(productIdValid);
        expect(firstProduct!.stock).toBe(2);

        const bonusProduct = await Product.findByPk(bonusProductIdValid);
        expect(bonusProduct!.stock).toBe(0);
    });

    test("Ignore fake price sent by the client", async () => {
        const { csrfAgent, token, dataAddress, orderIdValid, bonusProductIdValid, productIdValid } = fixture;

        await OrderItem.destroy({
            where: {
                order_id: orderIdValid,
                product_id: bonusProductIdValid,
            },
        });

        const response = await csrfAgent
            .post("/api/orders")
            .set("Cookie", `token=${token}`)
            .set("Idempotency-Key", "fake-price-test")
            .send({
                ...dataAddress,
                items: [
                    {
                        product_id: productIdValid,
                        quantity: 1,
                        price: 1,
                    },
                ],
            });

        expect(response.status).toBe(201);

        const order = await Order.findByPk(orderIdValid);
        expect(order!.status).toBe("processing");
        expect(order!.total_amount).toBe("60000000.00");

        const orderItems = await OrderItem.findAll({
            where: { order_id: orderIdValid },
        });
        expect(orderItems).toHaveLength(1);
        expect(orderItems[0]!.price_at_that_time).toBe("30000000.00");

        const firstProduct = await Product.findByPk(productIdValid);
        expect(firstProduct!.stock).toBe(0);
    });
});
