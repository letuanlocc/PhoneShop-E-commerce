import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { createTestToken, createTestTokenUser } from "../helpers/auth.js";
import { createCsrfAgent } from "../helpers/csrf.js";

type HttpMethod = "get" | "post" | "patch" | "delete";

const adminRoutes: Array<[HttpMethod, string]> = [
    // Web admin
    ["get", "/admin"],

    // /api/admin - Products
    ["get", "/api/admin/products"],
    ["post", "/api/admin/products"],
    ["get", "/api/admin/products/1"],
    ["patch", "/api/admin/products/1"],
    ["delete", "/api/admin/products/1"],

    // /api/admin - Categories
    ["get", "/api/admin/categories"],
    ["post", "/api/admin/categories"],
    ["get", "/api/admin/categories/1"],
    ["delete", "/api/admin/categories/1"],

    // /api/admin - Orders
    ["get", "/api/admin/orders"],
    ["patch", "/api/admin/orders/1"],

    // /api/admin - Price changes
    ["get", "/api/admin/products/1/price-changes"],
    ["post", "/api/admin/products/1/price-changes"],
    ["post", "/api/admin/bulk-price-changes/preview"],
    ["post", "/api/admin/bulk-price-changes"],
    ["get", "/api/admin/price-comparisons"],

    // /api/admin - Competitor prices
    ["get", "/api/admin/products/1/competitor-prices"],
    ["post", "/api/admin/products/1/competitor-prices"],
    ["post", "/api/admin/competitor-prices/import"],
    ["delete", "/api/admin/competitor-prices/1"],
];

let originalJwtSecret: string | undefined;
let csrfAgent: Awaited<ReturnType<typeof createCsrfAgent>>;

describe("Role authorization (admin routes)", () => {
    beforeEach(async () => {
        csrfAgent = await createCsrfAgent();
        originalJwtSecret = process.env.JWT_SECRET;
    });

    afterEach(() => {
        vi.restoreAllMocks();
        if (originalJwtSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = originalJwtSecret;
        }
    });
    //Have role but role === 'customer'
    test.each(adminRoutes)(
        "customer cannot access %s %s (403 Access denied)",
        async (method, path) => {
            const token = createTestTokenUser();

            const response = await csrfAgent[method](path).set(
                "Cookie",
                `token=${token}`
            );

            expect(response.status).toBe(403);
            expect(response.text).toBe("Access denied");
        }
    );
    ////a lack of role field
    test.each([["get", "/admin"],["post", "/api/admin/products"],] as Array<[HttpMethod, string]>)(
        "valid token without role claim cannot access %s %s (403 Access denied)",
        async (method, path) => {
            const token = createTestToken({
                userName: "no-role-user",
                userId: 9,
                email: "norole@example.com",
            });

            const response = await csrfAgent[method](path).set(
                "Cookie",
                `token=${token}`
            );

            expect(response.status).toBe(403);
            expect(response.text).toBe("Access denied");
        }
    );
});
