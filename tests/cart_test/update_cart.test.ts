import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"
import User from "../../models/User.js";
import * as cartService from "../../services/cartService.js";
import 'dotenv/config'; 
import Product from "../../models/Product.js";
import Order from "../../models/Order.js";
import { randomUUID } from 'node:crypto';

let originalJwtSecret: string | undefined;
let productIdValid: number;
let userIdValid: number;
let orderIdValid: number | unknown;

describe("Test add cart", () =>{
    beforeEach(async () => {
        originalJwtSecret = process.env.JWT_SECRET;
        const user = await User.create({
            username: 'test-user-update-cart',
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

        const addCartItem = await cartService.addItem(userIdValid, productIdValid, 1, "test-idempotentcy")

        orderIdValid = addCartItem.orderId 
    });
    afterEach(async() => {
        vi.restoreAllMocks();
        await Product.destroy({ where: { id: productIdValid} });
        await User.destroy({ where: { id: userIdValid } })
        orderIdValid ? await Order.destroy({ where: { id: orderIdValid }}) : "bản ghi tạo không thành công"

        if (originalJwtSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = originalJwtSecret;
        }
    })
    test("Test cart if have order existing", async() =>{
        const addCartItem = await cartService.addItem(userIdValid, productIdValid, 1, "test-idempotentcy")
        expect(addCartItem.quantity).toBe(2)
        expect(addCartItem.status).toBe(200)
    })
})
