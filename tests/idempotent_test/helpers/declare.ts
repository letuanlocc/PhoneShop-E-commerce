import { beforeEach, describe, expect, test, vi } from "vitest";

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

    return {req, res, next}
}