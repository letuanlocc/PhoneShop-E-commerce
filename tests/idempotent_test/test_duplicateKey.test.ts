import * as idempotencyMiddleware from "../../middleware/idempotencyMiddleware.js";
import { beforeEach, describe, expect, test, vi } from "vitest";
import IdempotencyKey from "../../models/IdempotencyKey.js";
import { UniqueConstraintError } from "sequelize";
import crypto from "node:crypto";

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
        const req = {
            method: "POST",
            header: vi.fn().mockReturnValue("test-vi"),
            user: { userId: 1 },
            body: { },
        } as any;

        const res = {
            status: vi.fn().mockReturnThis(),
            json: vi.fn().mockReturnThis(),
            on: vi.fn(),
        } as any;
        const next = vi.fn();

        vi.mocked(IdempotencyKey.create).mockRejectedValueOnce(
            new UniqueConstraintError({}),
        );

        vi.mocked(IdempotencyKey.findOne).mockResolvedValueOnce({
            key: "test-vi",
            user_id: 1,
            request_hash: "khac-voi-request-hien-tai",
            status: "completed",
            response_status: 422,
            response_body: {},
        } as any);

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
        const req = {
            method: "POST",
            baseUrl: "/api/cart",
            path: "/items",
            header: vi.fn().mockReturnValue("test-vi"),
            user: { userId: 1 },
            body: {},
        } as any;

        const res = {
            status: vi.fn().mockReturnThis(),
            json: vi.fn().mockReturnThis(),
            on: vi.fn(),
        } as any;

        const next = vi.fn();

        const fingerprint =`${req.method}:${req.baseUrl}${req.path}:${JSON.stringify(req.body)}`;
        const requestHash = crypto.createHash("sha256").update(fingerprint).digest("hex");

        vi.mocked(IdempotencyKey.create).mockRejectedValueOnce(
            new UniqueConstraintError({}),
        );

        vi.mocked(IdempotencyKey.findOne).mockResolvedValueOnce({
            key: "test-vi",
            user_id: 1,
            request_hash: requestHash,
            status: "processing",
            response_status: null,
            response_body: null,
        } as any);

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
        const req = {
            method: "POST",
            baseUrl: "/api/cart",
            path: "/items",
            header: vi.fn().mockReturnValue("test-vi"),
            user: { userId: 1 },
            body: { productId: 42, quantity: 1 },
        } as any;

        const res = {
            status: vi.fn().mockReturnThis(),
            json: vi.fn().mockReturnThis(),
            on: vi.fn(),
        } as any;
        const next = vi.fn();

        const fingerprint =
            `${req.method}:${req.baseUrl}${req.path}:${JSON.stringify(req.body)}`;
        const requestHash = crypto
            .createHash("sha256")
            .update(fingerprint)
            .digest("hex");

        vi.mocked(IdempotencyKey.create).mockRejectedValueOnce(
            new UniqueConstraintError({}),
        );

        vi.mocked(IdempotencyKey.findOne).mockResolvedValueOnce({
            key: "test-vi",
            user_id: 1,
            request_hash: requestHash,
            status: "completed",
            response_status: 200,
            response_body: {
                message: "Kết quả cũ",
            },
        } as any);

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
        const req = {
            method: "POST",
            baseUrl: "/api/cart",
            path: "/items",
            header: vi.fn().mockReturnValue("test-vi"),
            user: { userId: 1 },
            body: { productId: 42 },
        } as any;

        const res = {
            status: vi.fn().mockReturnThis(),
            json: vi.fn().mockReturnThis(),
            on: vi.fn(),
        } as any;
        const next = vi.fn();

        vi.mocked(IdempotencyKey.create).mockRejectedValueOnce(
            new UniqueConstraintError({}),
        );

        vi.mocked(IdempotencyKey.findOne).mockResolvedValueOnce({
            key: "test-vi",
            user_id: 1,
            request_hash: "hash-khac",
            status: "processing",
            response_status: null,
            response_body: null,
        } as any);

        await idempotencyMiddleware.idempotency(req, res, next);

        expect(res.status).toHaveBeenCalledWith(422);
        expect(res.json).toHaveBeenCalledWith({
            message: "Key này đã dùng cho request khác",
        });
        expect(next).not.toHaveBeenCalled();
    });
});