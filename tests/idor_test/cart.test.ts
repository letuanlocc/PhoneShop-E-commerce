import { afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { OrderItem } from "../../models/index.js";
import { createCsrfAgent } from "../helpers/csrf.js";
import { setupCartFixture } from "./helper/cart.js";

describe("IDOR - /api/cart", () => {
    let csrfAgent: Awaited<ReturnType<typeof createCsrfAgent>>;
    let fixture: Awaited<ReturnType<typeof setupCartFixture>>;

    beforeAll(async () => {
        csrfAgent = await createCsrfAgent();
    });

    beforeEach(async () => {
        fixture = await setupCartFixture();
    });

    afterEach(async () => {
        await fixture.cleanup();
    });

    test("User A cannot delete item in User B's cart (404)", async () => {
        const response = await csrfAgent
            .delete(`/api/cart/items/${fixture.productBId}`)
            .set("Cookie", `token=${fixture.tokenA}`);

        expect(response.status).toBe(404);
        const item = await OrderItem.findOne({ where: { product_id: fixture.productBId } });
        expect(item).not.toBeNull();
    });
});
