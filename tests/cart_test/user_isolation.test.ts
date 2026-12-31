import { afterEach, beforeEach, describe, expect, test } from "vitest";
import Order from "../../models/Order.js";
import OrderItem from "../../models/OrderItem.js";
import { setupCartIsolationFixture } from "./helper/user_isolation.js";

describe("Test user isolation different order cart", () => {
    let fixture: Awaited<ReturnType<typeof setupCartIsolationFixture>>;

    beforeEach(async () => {
        fixture = await setupCartIsolationFixture(false);
    });

    afterEach(async () => {
        await fixture.cleanup();
    });

    test("Test user isolation but they order different product", async () => {
        const { csrfAgent, tokenA, tokenB, productIdValidA, orderIdValidA } = fixture;

        const responseOk = await csrfAgent
            .patch(`/api/cart/items/${productIdValidA}`)
            .set("Cookie", `token=${tokenA}`)
            .send({
                productId: productIdValidA,
                quantity: 1,
            });

        const reponseIsolation = await csrfAgent
            .patch(`/api/cart/items/${productIdValidA}`)
            .set("Cookie", `token=${tokenB}`)
            .send({
                productId: productIdValidA,
                quantity: 2,
            });

        const cartA = await Order.findByPk(orderIdValidA, {
            include: [
                {
                    model: OrderItem,
                    attributes: ["quantity"],
                },
            ],
        });

        const itemsA = cartA?.OrderItems ?? [];

        expect(reponseIsolation.status).toBe(404);
        expect(responseOk.status).toBe(200);

        expect(itemsA[0]?.quantity).toBe(1);
        expect(cartA!.total_amount).toBe("30000000.00");

        expect(responseOk.body.message).toBe("Đã cập nhật giỏ hàng");
    });
});

describe("Test user isolation same order cart", () => {
    let fixture: Awaited<ReturnType<typeof setupCartIsolationFixture>>;

    beforeEach(async () => {
        fixture = await setupCartIsolationFixture(true);
    });

    afterEach(async () => {
        await fixture.cleanup();
    });

    test("Test user isolation but they order same product", async () => {
        const {
            csrfAgent,
            tokenA,
            tokenB,
            productIdValidA,
            orderIdValidA,
            orderIdValidB,
        } = fixture;

        const responseOk = await csrfAgent
            .patch(`/api/cart/items/${productIdValidA}`)
            .set("Cookie", `token=${tokenA}`)
            .send({
                productId: productIdValidA,
                quantity: 1,
            });

        const reponseIsolation = await csrfAgent
            .patch(`/api/cart/items/${productIdValidA}`)
            .set("Cookie", `token=${tokenB}`)
            .send({
                productId: productIdValidA,
                quantity: 2,
            });

        const cartA = await Order.findByPk(orderIdValidA, {
            include: [
                {
                    model: OrderItem,
                    attributes: ["quantity"],
                },
            ],
        });
        const cartB = await Order.findByPk(orderIdValidB, {
            include: [
                {
                    model: OrderItem,
                    attributes: ["quantity"],
                },
            ],
        });

        const itemsB = cartB?.OrderItems ?? [];
        const itemsA = cartA?.OrderItems ?? [];

        expect(reponseIsolation.status).toBe(200);
        expect(responseOk.status).toBe(200);

        expect(itemsA[0]?.quantity).toBe(1);
        expect(itemsB[0]?.quantity).toBe(2);

        expect(cartA!.total_amount).toBe("30000000.00");
        expect(cartB?.total_amount).toBe("60000000.00");

        expect(itemsA).toHaveLength(1);
        expect(itemsB).toHaveLength(1);

        expect(responseOk.body.message).toBe("Đã cập nhật giỏ hàng");
    });
});
