import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import app from "../../app.js";
import request from "supertest";
import * as cartService from "../../services/cartService.js";
import jwt from "jsonwebtoken";
import 'dotenv/config'; 
import { createCsrfAgent } from "../helpers/csrf.js";

let originalJwtSecret: string | undefined;
let csrfAgent: Awaited<ReturnType<typeof createCsrfAgent>>;
let err: string | unknown
const SECRET = "test-secret";

describe("Test validate data resgister", () => {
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
    //Test happy-path đã có bên test_api ở hàm test POST /api/cart/items
    test("Test jwt malformed", async() => {
        const tokenFake= "fakeToken321"
        //sử dụng api giả định POST /api/cart/items
        const addCartItem = vi.spyOn(cartService, 'addItem').mockResolvedValue({
            status: 200,
            message: "Đã thêm sản phẩm vào giỏ hàng",
        });

        const addResponse = await csrfAgent
            .post('/api/cart/items')
            .set("Cookie", `token=${tokenFake}`) 
            .set("Idempotency-Key", "test-key-123")
        expect(addResponse.status).toBe(302);

        expect(addCartItem ).toHaveBeenCalledTimes(0);

        expect(addResponse.headers.location).toBe('/login')    
    })  

    test("jwt sai chữ ký -> redirect /login", async () => {
        const token = jwt.sign({ userId: 7 }, "secret-khac");
        const addItem = vi.spyOn(cartService, "addItem");

        const res = await csrfAgent
            .post("/api/cart/items")
            .set("Cookie", `token=${token}`)
            .set("Idempotency-Key", "test-key-123");

        expect(res.status).toBe(302);
        expect(res.headers.location).toBe("/login");
        expect(addItem).not.toHaveBeenCalled();
    });

    test("jwt hết hạn -> redirect /login", async () => {
        const secretRoot = process.env.JWT_SECRET 
        const token = jwt.sign({ userId: 7 }, secretRoot!, { expiresIn: -10 });
        const addItem = vi.spyOn(cartService, "addItem");

        const res = await csrfAgent
            .post("/api/cart/items")
            .set("Cookie", `token=${token}`)
            .set("Idempotency-Key", "test-key-123");

        expect(res.status).toBe(302);
        expect(res.headers.location).toBe("/login");
        expect(addItem).not.toHaveBeenCalled();
    });
})