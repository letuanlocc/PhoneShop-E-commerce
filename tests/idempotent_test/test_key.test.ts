import * as idempotencyMiddleware from '../../middleware/idempotencyMiddleware.js';
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import IdempotencyKey from "../../models/IdempotencyKey.js";


vi.mock("../../models/IdempotencyKey.js", () => ({
  default: {
    findOne: vi.fn(),
    create: vi.fn(),
    destroy: vi.fn().mockResolvedValue(0),
  },
}));

describe("Test key situations", () => {
    test("Test a lack of key" , async() =>{
        const req = {
            header: vi.fn().mockReturnValue(undefined),
            user: { userId: 1 },
            body: {},
        } as any;

        const res = {
            status: vi.fn().mockReturnThis(),
            json: vi.fn().mockReturnThis(),
            on: vi.fn()
        } as any;

        const next = vi.fn();

        await idempotencyMiddleware .idempotency(req, res, next);

        expect(res.status).toHaveBeenCalledWith(400);

        expect(res.json).toHaveBeenCalledWith({
            message: "Thiếu header Idempotency-Key",
        });

        expect(next).not.toHaveBeenCalled();
            
        expect(IdempotencyKey.destroy).not.toHaveBeenCalled();
    })

    test("Test login", async() => {
        const req = {
            header: vi.fn().mockReturnValue("test-vi"),
            user: undefined,
        } as any;

        const res = {
            status: vi.fn().mockReturnThis(),
            json: vi.fn().mockReturnThis(),
            on: vi.fn()
        } as any;

        const next = vi.fn();

        await idempotencyMiddleware .idempotency(req, res, next);
        
        expect(res.status).toHaveBeenCalledWith(401)
        expect(res.json).toHaveBeenCalledWith({message: "Chưa đăng nhập"})
    })
})  

