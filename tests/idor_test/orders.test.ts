import { afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { Order } from "../../models/index.js";
import { createCsrfAgent } from "../helpers/csrf.js";
import { setupOrdersFixture } from "./helper/orders.js";

const orderMutationCases = [
    {
        label: "cancel User B's processing order",
        orderKey: "processingOrderBId" as const,
        body: { status: "cancelled" },
        expectedStatus: "processing",
    },
    {
        label: "confirm delivery of User B's shipping order",
        orderKey: "shippingOrderBId" as const,
        body: { status: "delivered" },
        expectedStatus: "shipping",
    },
];

describe("IDOR - /api/orders", () => {
    let csrfAgent: Awaited<ReturnType<typeof createCsrfAgent>>;
    let fixture: Awaited<ReturnType<typeof setupOrdersFixture>>;

    beforeAll(async () => {
        csrfAgent = await createCsrfAgent();
    });

    beforeEach(async () => {
        fixture = await setupOrdersFixture();
    });

    afterEach(async () => {
        await fixture.cleanup();
    });

    test.each(orderMutationCases)(
        "User A cannot $label (404)",
        async ({ orderKey, body, expectedStatus }) => {
            const orderId = fixture[orderKey];

            const response = await csrfAgent
                .patch(`/api/orders/${orderId}`)
                .set("Cookie", `token=${fixture.tokenA}`)
                .send(body);

            expect(response.status).toBe(404);
            const order = await Order.findByPk(orderId);
            expect(order?.status).toBe(expectedStatus);
        }
    );

    test("User A cannot read User B's orders via GET /api/orders", async () => {
        const response = await csrfAgent
            .get("/api/orders?status=all&page=1")
            .set("Cookie", `token=${fixture.tokenA}`);

        expect(response.status).toBe(200);
        expect(response.body.empty).toBe(true);
        expect(response.body.html).not.toContain(String(fixture.processingOrderBId));
        expect(response.body.html).not.toContain(String(fixture.shippingOrderBId));
    });
});
