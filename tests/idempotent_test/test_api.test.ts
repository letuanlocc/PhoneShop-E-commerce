import * as idempotencyMiddleware from '../../middleware/idempotencyMiddleware.js';
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import * as idempotentKey from '../../client/shared/idempotentKey.js';
import { createTestToken } from "../helpers/auth.js";
import * as cartService from "../../services/cartService.js";
import IdempotencyKey from "../../models/IdempotencyKey.js";
import app from "../../app.js";
import request from "supertest";
import { storage } from '../../client/shared/storage.js';
import * as orderService from "../../services/orderService.js";
import type { Request, Response, NextFunction } from "express";


let originalJwtSecret: string | undefined;

//test
describe("Test idempotency api", () => {
    beforeEach(() => {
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

    test("Test POST /api/cart/items ", async() => {
        const token = createTestToken ()

        const addCartItem = vi.spyOn(cartService, 'addItem').mockResolvedValue({
            status: 200,
            message: "Đã thêm sản phẩm vào giỏ hàng",
        });

        const addResponse = await request(app)
            .post('/api/cart/items')
            .set("Cookie", `token=${token}`) 
            .set("Idempotency-Key", "test-key-123")
            .send({ productId: 42, quantity: 1});
        expect(addResponse.status).toBe(200);

        expect(addCartItem ).toHaveBeenCalledWith(7,42,1,"test-key-123");
    })  

    test("Test /api/orders ", async() =>{
        const token = createTestToken ()

        const createOrder = vi.spyOn(orderService, 'placeOrder').mockResolvedValue({
            status: 201,
            message: "Đặt hàng thành công",
        });

        const addResponse = await request(app)
            .post('/api/orders')
            .set("Cookie", `token=${token}`) 
            .set("Idempotency-Key", "test-key-123")
            .send({ req_body: "test_body" });
        expect(addResponse.status).toBe(201);

         expect(createOrder ).toHaveBeenCalledWith(7,"test-key-123",{ req_body: "test_body" });

    })
})