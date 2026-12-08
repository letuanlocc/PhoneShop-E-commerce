import * as idempotencyMiddleware from '../../middleware/idempotencyMiddleware.js';
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import IdempotencyKey from "../../models/IdempotencyKey.js";


//có key lần đầu
describe("Completed Idempotentcy", () => {
    afterEach(async () => {
        await IdempotencyKey.destroy({
            where: {
                key: "test-vi",
                user_id: 1,
            },
        });
    });
    test("Test completed key", async() => {
    const req = {
        method: "POST",
        baseUrl: "/api/cart",
        path: "/items",
        header: vi.fn().mockReturnValue("test-vi"),
        user: { userId: 1 },
        body: {Product: 42, quantity: 1},
    } as any;

    const res = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn().mockReturnThis(),
        on: vi.fn(),
    } as any;

    const next = vi.fn();

    await idempotencyMiddleware.idempotency(req,res,next)

    const record = await IdempotencyKey.findOne({
        where: { key: "test-vi", user_id: 1 },
    });

    expect(record).not.toBeNull();
    expect(record?.status).toBe("processing");

})
})
