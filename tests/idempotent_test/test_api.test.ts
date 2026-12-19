import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { createTestTokenUser } from "../helpers/auth.js";
import * as cartService from "../../services/cartService.js";
import app from "../../app.js";
import request from "supertest";
import * as orderService from "../../services/orderService.js";
import IdempotencyKey from "../../models/IdempotencyKey.js";
import { createCsrfAgent } from "../helpers/csrf.js";


let originalJwtSecret: string | undefined;
let csrfAgent: Awaited<ReturnType<typeof createCsrfAgent>>;
const idempotencyKeys: string[] = [];

//test
describe("Test idempotency api", () => {
    beforeEach(async () => {
        csrfAgent = await createCsrfAgent();
        originalJwtSecret = process.env.JWT_SECRET;
        idempotencyKeys.length = 0;
    });

    afterEach(async () => {
        vi.restoreAllMocks();
        if (originalJwtSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = originalJwtSecret;
        }
        await Promise.all(idempotencyKeys.map((key) =>
            IdempotencyKey.destroy({ where: { user_id: 7, key } }),
        ));
    });

    test("Test POST /api/cart/items ", async() => {
        const token = createTestTokenUser ()
        const idempotencyKey = randomUUID();
        idempotencyKeys.push(idempotencyKey);

        const addCartItem = vi.spyOn(cartService, 'addItem').mockResolvedValue({
            status: 200,
            message: "Đã thêm sản phẩm vào giỏ hàng",
        });

        const addResponse = await csrfAgent
            .post('/api/cart/items')
            .set("Cookie", `token=${token}`) 
            .set("Idempotency-Key", idempotencyKey)
            .send({ productId: 42, quantity: 1});
        expect(addResponse.status).toBe(200);

        expect(addCartItem ).toHaveBeenCalledWith(7,42,1,idempotencyKey);
    })  

    test("Test /api/orders ", async() =>{
        const token = createTestTokenUser ()
        const idempotencyKey = randomUUID();
        idempotencyKeys.push(idempotencyKey);
        const body = {
            name: "Tuanloc",
            phone: "0123456789",
            address: "123 Le Hong Phong",
        };
        const createOrder = vi.spyOn(orderService, 'placeOrder').mockResolvedValue({
            status: 201,
            message: "Đặt hàng thành công",
        });

        const addResponse = await csrfAgent
            .post('/api/orders')
            .set("Cookie", `token=${token}`) 
            .set("Idempotency-Key", idempotencyKey)
            .send(body);
        expect(addResponse.status).toBe(201);

         expect(createOrder ).toHaveBeenCalledWith(7,idempotencyKey,body);
    })
})