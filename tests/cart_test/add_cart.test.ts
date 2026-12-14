import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import User from "../../models/User.js";
import * as cartService from "../../services/cartService.js";
import 'dotenv/config'; 
import Product from "../../models/Product.js";
import { randomUUID } from 'node:crypto';
import app from "../../app.js";
import request from "supertest";
import { createTestToken } from "../helpers/auth.js";



let originalJwtSecret: string | undefined;
let productIdValid: number;
let userIdValid: number;

let dataUser = {
    username: 'test-user-add-cart',
    email: `${randomUUID()}@example.com`,
    password: 'test-password',
    role: 'customer'
}

describe("Test add cart", () =>{
    beforeEach(async () => {
        originalJwtSecret = process.env.JWT_SECRET;
        const user = await User.create(dataUser);

        const product = await Product.create({
            name: 'testviCart',
            slug: `test-vi-cart-${randomUUID()}`,
            price: '30000000.00',
            stock: 2,
        })

        userIdValid= user.id
        productIdValid = product.id;
    });
    afterEach(async() => {
        vi.restoreAllMocks();
        await Product.destroy({ where: { id: productIdValid} });
        await User.destroy({ where: { id: userIdValid } })
        if (originalJwtSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = originalJwtSecret;
        }
    })
    test("Test cart if enough quantity and not enough", async() =>{
        let dataUserForToken = {
            ...dataUser,
            userId: userIdValid
        }
        const token = createTestToken(dataUserForToken)

        const responseOk = await request(app)
            .post('/api/cart/items')
            .set("Cookie", `token=${token}`)
            .set("Idempotency-Key", "test-key-123")
            .send({
                productId: productIdValid,
                quantity: 1
            });
        console.log(responseOk.status);
        console.log(responseOk.body);
        expect(responseOk.status).toBe(201);

        const responseFail = await request(app)
            .post('/api/cart/items')
            .set("Cookie", `token=${token}`)
            .set("Idempotency-Key", "test-key-456")
            .send({
                productId: productIdValid,
                quantity: 2
            });
        expect(responseFail.status).toBe(400);
    })
})
