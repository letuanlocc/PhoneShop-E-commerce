import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import User from "../../models/User.js";
import * as cartService from "../../services/cartService.js";
import 'dotenv/config'; 
import Product from "../../models/Product.js";
import { randomUUID } from 'node:crypto';

let originalJwtSecret: string | undefined;
let productIdValid: number;
let userIdValid: number;

describe("Test add cart", () =>{
    beforeEach(async () => {
        originalJwtSecret = process.env.JWT_SECRET;
        const user = await User.create({
            username: 'test-user-add-cart',
            email: `${randomUUID()}@example.com`,
            password: 'test-password',
            role: 'customer'
        });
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
        const addCartItem1 = await cartService.addItem(userIdValid, productIdValid, 1, "test-idempotentcy")
        const addCartItem2 = await cartService.addItem(userIdValid, productIdValid, 2, "test-idempotentcy")
        expect(addCartItem1.status).toBe(201)
        expect(addCartItem2.status).toBe(400)
    })
})
