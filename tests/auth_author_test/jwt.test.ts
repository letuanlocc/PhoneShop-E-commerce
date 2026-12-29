import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import jwt from "jsonwebtoken";
import 'dotenv/config';
import * as cartService from "../../services/cartService.js";
import * as orderService from "../../services/orderService.js";
import * as productAdminService from "../../services/productAdminService.js";
import { createCsrfAgent } from "../helpers/csrf.js";

let originalJwtSecret: string | undefined;
let csrfAgent: Awaited<ReturnType<typeof createCsrfAgent>>;

const invalidTokenCases = [
    {
        name: "malformed",
        makeToken: () => "fakeToken321",
    },
    {
        name: "sai chữ ký",
        makeToken: () => jwt.sign({ userId: 7, role: "admin" }, "secret-khac"),
    },
    {
        name: "hết hạn",
        makeToken: () =>
            jwt.sign({ userId: 7, role: "admin" }, process.env.JWT_SECRET!, {
                expiresIn: -10,
            }),
    },
];

describe("JWT validation across requireAuth, requireAdmin, and checkUser", () => {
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

    test.each(invalidTokenCases)(
        "requireAuth - jwt $name -> redirect /login",
        async ({ makeToken }) => {
            const token = makeToken();
            const addItem = vi.spyOn(cartService, "addItem");

            const res = await csrfAgent
                .post("/api/cart/items")
                .set("Cookie", `token=${token}`)
                .set("Idempotency-Key", "test-key-123");

            expect(res.status).toBe(302);
            expect(res.headers.location).toBe("/login");
            expect(addItem).not.toHaveBeenCalled();
        }
    );

    test.each(invalidTokenCases)(
        "requireAdmin (POST /api/admin/products) - jwt $name -> redirect /login",
        async ({ makeToken }) => {
            const token = makeToken();
            const createProduct = vi.spyOn(productAdminService, "createProduct");

            const res = await csrfAgent
                .post("/api/admin/products")
                .set("Cookie", `token=${token}`);

            expect(res.status).toBe(302);
            expect(res.headers.location).toBe("/login");
            expect(createProduct).not.toHaveBeenCalled();
        }
    );

    test.each(invalidTokenCases)(
        "requireAdmin (GET /admin) - jwt $name -> redirect /login",
        async ({ makeToken }) => {
            const token = makeToken();
            const countOrders = vi.spyOn(orderService, "countOrdersByStatus");

            const res = await csrfAgent
                .get("/admin")
                .set("Cookie", `token=${token}`);

            expect(res.status).toBe(302);
            expect(res.headers.location).toBe("/login");
            expect(countOrders).not.toHaveBeenCalled();
        }
    );

    test.each(invalidTokenCases)(
        "checkUser (GET /) - jwt $name -> vẫn vào trang chủ như khách (không redirect /login)",
        async ({ makeToken }) => {
            const token = makeToken();
            const verifySpy = vi.spyOn(jwt, "verify");

            const res = await csrfAgent
                .get("/")
                .set("Cookie", `token=${token}`);

            expect(verifySpy).toHaveBeenCalledWith(token, process.env.JWT_SECRET);
            expect(res.headers.location).toBeUndefined();
            expect(res.status).not.toBe(302);
            expect(res.status).not.toBe(401);
            expect(res.status).not.toBe(403);
        }
    );
});
