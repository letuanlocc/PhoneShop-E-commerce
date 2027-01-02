import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import User from "../../models/User.js";
import Product from "../../models/Product.js";
import Order from "../../models/Order.js";
import { createTestToken } from "../helpers/auth.js";
import * as cartService from "../../services/cartService.js";
import 'dotenv/config'; 
import { randomUUID } from 'node:crypto';
import { createCsrfAgent } from "../helpers/csrf.js";

let originalJwtSecret: string | undefined;
let csrfAgent: Awaited<ReturnType<typeof createCsrfAgent>>;
let productIdValid: number;
let userIdValid: number;
let orderIdValid: number;

let dataUser = {
    username: 'test-userA-update-cart',
    email: `${randomUUID()}@example.com`,
    password: 'test-password',
    role: 'customer'
}

describe("Test checkout", () =>{
    beforeEach(async() => {
        csrfAgent = await createCsrfAgent();
        const user = await User.create(dataUser);

        const product = await Product.create({
            name: 'testviCart',
            slug: `test-vi-cart-${randomUUID()}`,
            price: '30000000.00',
            stock: 2,
        })

        productIdValid = product.id
        userIdValid = user.id

        const addCartItem = await cartService.addItem(userIdValid, productIdValid, 1, "test-idempotentcy")

        if (addCartItem.status !== 201 || typeof addCartItem.orderId !== 'number'){
            throw new Error("Failed to create cart item");
        }

        orderIdValid = addCartItem.orderId;

        originalJwtSecret = process.env.JWT_SECRET;
    });
    afterEach(async() => {
        vi.restoreAllMocks();
        if(orderIdValid) {
            await Order.destroy({ where: { id: orderIdValid } });
        }
        await Product.destroy({where: { id: productIdValid}});
        await User.destroy({where: { id: userIdValid} })
        if (originalJwtSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = originalJwtSecret;
        }
    });

    test("Duplicate request should not execute business logic twice", async () =>{
        let dataAddress = {
            name: 'Tuanloc',
            phone: '0123456789',
            address: '123 Lê Hồng Phong'
        }
        let dataUserForToken = {
            ...dataUser,
            userId: userIdValid
        }
        const token = createTestToken(dataUserForToken)

       const [response1, response2] = await Promise.all([
            csrfAgent
                .post('/api/orders')
                .set("Cookie", `token=${token}`)
                .set("Idempotency-Key", "concurrent-key")
                .send(dataAddress),

            csrfAgent
                .post('/api/orders')
                .set("Cookie", `token=${token}`)
                .set("Idempotency-Key", "concurrent-key")
                .send(dataAddress),
        ]);
        
        expect(response1.status).toBe(201);
        expect(response2.status).toBe(201);//bởi vì trả về status của response 1 thay vì thực hiện lần 2
        
        const orders = await Order.findAll({
            where: {
                user_id: userIdValid,
                status: "processing"
            },
            });
        expect(orders).toHaveLength(1);
        const product = await Product.findByPk(productIdValid);
        expect(product!.stock).toBe(1);
    })
})