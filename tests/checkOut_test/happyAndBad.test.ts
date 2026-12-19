import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import app from "../../app.js";
import request from "supertest";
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

    test("Test checkout happy-path and cancelled", async () =>{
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

        const findOrderBefore = await Order.findOne({where: {user_id: userIdValid}})
        expect(findOrderBefore!.status).toBe("pending")

        const addResponse = await csrfAgent
            .post('/api/orders')
            .set("Cookie", `token=${token}`) 
            .set("Idempotency-Key", "test-key-123")
            .send(dataAddress)
        expect(addResponse.status).toBe(201)

        const findOrderAfter = await Order.findOne({where: {user_id: userIdValid}})
        expect(findOrderAfter !.total_amount).toBe("30000000.00")
        expect(findOrderAfter !.status).toBe("processing")

        const findProduct = await Product.findOne({where: {id: productIdValid}})
        expect(findProduct!.stock).toBe(1)

        expect(addResponse.status).toBe(201)
    
        const updateResponse = await csrfAgent
            .patch(`/api/orders/${orderIdValid}`)
            .set("Cookie", `token=${token}`) 
            .set("Idempotency-Key", "test-key-123")
            .send({status: "cancelled"})
        expect(updateResponse.status).toBe(200)

        const findProductForUpdate = await Product.findOne({where: {id: productIdValid}})
        expect(findProductForUpdate !.stock).toBe(2)

        const findOrderForUpdate = await Order.findOne({where: {user_id: userIdValid}})
        expect(findOrderForUpdate!.status).toBe("cancelled")
    })

    test("Test checkout bad-path ", async () =>{
        let dataAddress = {
            name: 'Tuanloc',
            phone: '0123as789',
            address: '123 Lê Hồng Phong'
        }
        let dataUserForToken = {
            ...dataUser,
            userId: userIdValid
        }
        const token = createTestToken(dataUserForToken)

        const addResponse = await csrfAgent
            .post('/api/orders')
            .set("Cookie", `token=${token}`) 
            .set("Idempotency-Key", "test-key-123")
            .send(dataAddress)
        expect(addResponse.status).toBe(400)

        const findOrder = await Order.findOne({where: {user_id: userIdValid, status: "processing"}})
        expect(findOrder).toBeNull()

        const findProduct = await Product.findOne({where: {id: productIdValid}})
        expect(findProduct!.stock).toBe(2)
    })

    test("Test checkout bad-path with lack of important fields ", async () =>{
        let dataAddress = {
            name: 'Tuanloc',
            phone: '0123456789',
        }
        let dataUserForToken = {
            ...dataUser,
            userId: userIdValid
        }
        const token = createTestToken(dataUserForToken)

        const findOrderBefore = await Order.findOne({where: {user_id: userIdValid}})
        expect(findOrderBefore!.status).toBe("pending")

        const addResponse = await csrfAgent
            .post('/api/orders')
            .set("Cookie", `token=${token}`) 
            .set("Idempotency-Key", "test-key-123")
            .send(dataAddress)
        expect(addResponse.status).toBe(400)

        const findOrder = await Order.findOne({where: {user_id: userIdValid, status: "processing"}})
        expect(findOrder).toBeNull()

        const findProduct = await Product.findOne({where: {id: productIdValid}})
        expect(findProduct!.stock).toBe(2)
    })
})