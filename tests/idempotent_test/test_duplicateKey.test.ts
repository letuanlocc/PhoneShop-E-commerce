import * as idempotencyMiddleware from "../../middleware/idempotencyMiddleware.js";
import { beforeEach, describe, expect, test, vi } from "vitest";
import IdempotencyKey from "../../models/IdempotencyKey.js";
import { UniqueConstraintError } from "sequelize";
import crypto from "node:crypto";
import { createMockContent, declareIdempotency } from "./helpers/declare.js"

vi.mock("../../models/IdempotencyKey.js", () => ({
    default: {
        findOne: vi.fn(),
        create: vi.fn(),
        destroy: vi.fn().mockResolvedValue(0),
    },
}));

describe("Test duplicate key", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    test("Duplicate key but different body", async () => {
        const {req, res, next} = createMockContent({})

        declareIdempotency("khac-voi-request-hien-tai", "done", 422, {})

        await idempotencyMiddleware.idempotency(req, res, next);

        expect(IdempotencyKey.create).toHaveBeenCalledTimes(1);
        expect(IdempotencyKey.findOne).toHaveBeenCalledTimes(1);
        expect(res.status).toHaveBeenCalledWith(422);
        expect(res.json).toHaveBeenCalledWith({
            message: "Key này đã dùng cho request khác",
        });
        expect(next).not.toHaveBeenCalled();
        expect(res.on).not.toHaveBeenCalled();
        expect(IdempotencyKey.destroy).not.toHaveBeenCalled();
    });
    //
    test("Duplicate key while processing", async () => {
        const {req, res, next, requestHash} = createMockContent({})

        declareIdempotency(requestHash, "processing", null, null)

        await idempotencyMiddleware.idempotency(req, res, next);

        expect(IdempotencyKey.create).toHaveBeenCalledTimes(1);
        expect(IdempotencyKey.findOne).toHaveBeenCalledTimes(1);
        expect(res.status).toHaveBeenCalledWith(409);
        expect(res.json).toHaveBeenCalledWith({
            message: "Request đang được xử lý",
        });
        expect(next).not.toHaveBeenCalled();
        expect(res.on).not.toHaveBeenCalled();
        expect(IdempotencyKey.destroy).not.toHaveBeenCalled()
        ;
    });
    //
    test("Duplicate key but same body", async () => {
        const {req, res, next, requestHash} = createMockContent({productId: 42, quantity: 1 })

        declareIdempotency(requestHash, "done", 200, {message: "Kết quả cũ"})

        await idempotencyMiddleware.idempotency(req, res, next);

        expect(IdempotencyKey.create).toHaveBeenCalledTimes(1);
        expect(IdempotencyKey.findOne).toHaveBeenCalledTimes(1);
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith({
            message: "Kết quả cũ",
        });
        expect(next).not.toHaveBeenCalled();
        expect(res.on).not.toHaveBeenCalled();
        expect(IdempotencyKey.destroy).not.toHaveBeenCalled();
    });

    test("Processing key but different body", async () => {
        const {req, res, next} = createMockContent({productId: 42})

        declareIdempotency("hash-khac", "processing", null, null)

        await idempotencyMiddleware.idempotency(req, res, next);

        expect(res.status).toHaveBeenCalledWith(422);
        expect(res.json).toHaveBeenCalledWith({
            message: "Key này đã dùng cho request khác",
        });
        expect(next).not.toHaveBeenCalled();
    });
});