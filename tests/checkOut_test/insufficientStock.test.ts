import { afterEach, beforeEach, describe, expect, test } from "vitest";
import Product from "../../models/Product.js";
import Order from "../../models/Order.js";
import { setupCheckoutInsufficientFixture } from "./helper/insufficientStock.js";

let fixture: Awaited<ReturnType<typeof setupCheckoutInsufficientFixture>>;

describe("Test checkout insufficient stock", () => {
    beforeEach(async () => {
        fixture = await setupCheckoutInsufficientFixture();
    });

    afterEach(async () => {
        await fixture.cleanup();
    });

    test("Test checkout insufficient", async () => {
        const {
            csrfAgent,
            tokenA,
            tokenB,
            dataAddress,
            userIdValidA,
            userIdValidB,
            productIdValid,
            orderIdValidB,
        } = fixture;

        const addResponseA = await csrfAgent
            .post("/api/orders")
            .set("Cookie", `token=${tokenA}`)
            .set("Idempotency-Key", "test-key-123")
            .send(dataAddress);
        expect(addResponseA.status).toBe(201);

        const findOrderA = await Order.findOne({ where: { user_id: userIdValidA } });
        expect(findOrderA!.total_amount).toBe("60000000.00");
        expect(findOrderA!.status).toBe("processing");

        const addResponseB = await csrfAgent
            .post("/api/orders")
            .set("Cookie", `token=${tokenB}`)
            .set("Idempotency-Key", "test-key-123")
            .send(dataAddress);
        expect(addResponseB.status).toBe(400);
        expect(addResponseB.body.error).toBe("testviCart không đủ tồn kho");

        const findOrderB = await Order.findOne({ where: { user_id: userIdValidB } });
        expect(findOrderB).not.toBeNull();
        expect(findOrderB!.id).toBe(orderIdValidB);
        expect(findOrderB!.status).toBe("pending");

        const findProduct = await Product.findOne({ where: { id: productIdValid } });
        expect(findProduct!.stock).toBe(0);
    });
});
