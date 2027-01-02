import { beforeEach, describe, expect, test, vi } from "vitest";
import crypto from "node:crypto";
import IdempotencyKey from "../../../models/IdempotencyKey.js";
import { UniqueConstraintError } from "sequelize";

export function createMockContent(body = {}){
    const req = {
            method: "POST",
            baseUrl: "/api/cart",
            path: "/items",
            header: vi.fn().mockReturnValue("test-vi"),
            user: { userId: 1 },
            body
        } as any;

        const res = {
            status: vi.fn().mockReturnThis(),
            json: vi.fn().mockReturnThis(),
            on: vi.fn(),
        } as any;

        const next = vi.fn();

        const fingerprint =`${req.method}:${req.baseUrl}${req.path}:${JSON.stringify(req.body)}`;
        const requestHash = crypto.createHash("sha256").update(fingerprint).digest("hex");

    return {req, res, next, requestHash}
}

export function declareIdempotency(request_hash: string, status: string, response_status: number | null, response_body: Record<string, unknown> | null){

    vi.mocked(IdempotencyKey.create).mockRejectedValueOnce(
        new UniqueConstraintError({}),
    );

    vi.mocked(IdempotencyKey.findOne).mockResolvedValueOnce({
        key: "test-vi",
        user_id: 1,
        request_hash,
        status,
        response_status,
        response_body,
    } as any);
    
}
