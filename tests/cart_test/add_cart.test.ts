import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import User from "../../models/User.js";
import * as cartService from "../../services/cartService.js";
import 'dotenv/config'; 
import Product from "../../models/Product.js";
import { randomUUID } from 'node:crypto';
import app from "../../app.js";
import request from "supertest";
import { createTestToken } from "../helpers/auth.js";
import Order from "../../models/Order.js";
import OrderItem from "../../models/OrderItem.js";
import { createCsrfAgent } from "../helpers/csrf.js";


let originalJwtSecret: string | undefined;
let csrfAgent: Awaited<ReturnType<typeof createCsrfAgent>>;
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
        csrfAgent = await createCsrfAgent();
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

        const responseOk = await csrfAgent
            .post('/api/cart/items')
            .set("Cookie", `token=${token}`)
            .set("Idempotency-Key", "test-key-123")
            .send({
                productId: productIdValid,
                quantity: 1
            });
        const find  = await Order.findOne({
            where: {user_id: userIdValid},
            include: [{
                model: OrderItem,
                attributes: ["quantity"]
            }]
        })
        const items = find?.OrderItems ?? [];

        expect(items).toHaveLength(1);
        expect(find!.total_amount).toBe("30000000.00")
        expect(items[0]?.quantity).toBe(1);
        expect(responseOk.status).toBe(201);

        const responseFail = await csrfAgent
            .post('/api/cart/items')
            .set("Cookie", `token=${token}`)
            .set("Idempotency-Key", "test-key-456")
            .send({
                productId: productIdValid,
                quantity: 2
            });
        const findOrderItem = await OrderItem.findOne({
            where: {product_id: productIdValid}
        })
        expect(findOrderItem?.quantity).toBe(1) //unchanged
        expect(responseFail.body.error).toBe("Số lượng sản phẩm đã chọn lớn hơn số lượng tồn kho")
        expect(responseFail.status).toBe(400);
    })
})
