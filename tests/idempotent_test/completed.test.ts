import * as idempotencyMiddleware from '../../middleware/idempotencyMiddleware.js';
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import IdempotencyKey from "../../models/IdempotencyKey.js";
import { EventEmitter } from "node:events";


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

    const res = Object.assign(new EventEmitter(), {
        status: vi.fn().mockReturnThis(),
        json: vi.fn().mockReturnThis(),
    }) as any;

    const next = vi.fn();

    await idempotencyMiddleware.idempotency(req,res,next)

    await res.listeners("finish")[0]()

    const record = await IdempotencyKey.findOne({
        where: { key: "test-vi", user_id: 1, status: "processing" },
    });

    expect(next).toHaveBeenCalledOnce();
    expect(res.listenerCount("finish")).toBe(1);
    expect(record).toBeNull();
    
})
})
