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
let userIdValidA: number;
let orderIdValidA: number;
let userIdValidB: number;
let orderIdValidB: number;
let productIdValidBonus: number;
let orderIdValidBonus: number;

let dataUserA = {
    username: 'test-userA-update-cart',
    email: `${randomUUID()}@example.com`,
    password: 'test-password',
    role: 'customer'
}

let dataUserB = {
    username: 'test-userB-update-cart',
    email: `${randomUUID()}@example.com`,
    password: 'test-password',
    role: 'customer'
}

describe("Test checkout", () =>{
    beforeEach(async() => {
        csrfAgent = await createCsrfAgent();
        const userA = await User.create(dataUserA);
        const userB = await User.create(dataUserB);

        const product = await Product.create({
            name: 'testviCart',
            slug: `test-vi-cart-${randomUUID()}`,
            price: '30000000.00',
            stock: 2,
        })

        productIdValid = product.id
        userIdValidA = userA.id
        userIdValidB = userB.id
 
        const addCartItemA = await cartService.addItem(userIdValidA, productIdValid, 2, "test-idempotentcy-a")
        const addCartItemB = await cartService.addItem(userIdValidB, productIdValid, 2, "test-idempotentcy-b")

        if (addCartItemA.status !== 201 || typeof addCartItemA.orderId !== 'number'){
            throw new Error("Failed to create cart item");
        }
        if (addCartItemB.status !== 201 || typeof addCartItemB.orderId !== 'number'){
            throw new Error("Failed to create cart item");
        }

        orderIdValidA = addCartItemA.orderId;
        orderIdValidB = addCartItemB.orderId;

        originalJwtSecret = process.env.JWT_SECRET;
    });

    afterEach(async() => {
        vi.restoreAllMocks();
        if(orderIdValidA) {
            await Order.destroy({ where: { id: orderIdValidA } });
        }
        if(orderIdValidB) {
            await Order.destroy({ where: { id: orderIdValidB } });
        }
        await Product.destroy({where: { id: productIdValid}});
        await User.destroy({where: { id: userIdValidA} })
        await User.destroy({where: { id: userIdValidB} })

        if (originalJwtSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = originalJwtSecret;
        }
    });

    test("Test checkout insufficient", async () =>{
        let dataAddress = {
            name: 'Tuanloc',
            phone: '0123456789',
            address: '123 Lê Hồng Phong'
        }
        let dataUserForTokenA = {
            ...dataUserA,
            userId: userIdValidA
        }
         let dataUserForTokenB = {
            ...dataUserB,
            userId: userIdValidB
        }
        const tokenA = createTestToken(dataUserForTokenA)
        const tokenB = createTestToken(dataUserForTokenB)

        const addResponseA = await csrfAgent
            .post('/api/orders')
            .set("Cookie", `token=${tokenA}`) 
            .set("Idempotency-Key", "test-key-123")
            .send(dataAddress)
        expect(addResponseA.status).toBe(201)

        const findOrderA = await Order.findOne({where: {user_id: userIdValidA}})
        expect(findOrderA!.total_amount).toBe("60000000.00")
        expect(findOrderA!.status).toBe("processing")

        const addResponseB = await csrfAgent
            .post('/api/orders')
            .set("Cookie", `token=${tokenB}`) 
            .set("Idempotency-Key", "test-key-123")
            .send(dataAddress)
        expect(addResponseB.status).toBe(400)
        expect(addResponseB.body.error).toBe("testviCart không đủ tồn kho")

        const findOrderB = await Order.findOne({where: {user_id: userIdValidB}})
        expect(findOrderB).not.toBeNull();
        expect(findOrderB!.id).toBe(orderIdValidB);
        expect(findOrderB!.status).toBe("pending");

        const findProduct = await Product.findOne({where: {id: productIdValid}})
        expect(findProduct!.stock).toBe(0)
    })
})

describe("Test transaction", () =>{
    beforeEach(async() => {
        csrfAgent = await createCsrfAgent();
        const userA = await User.create(dataUserA);

        const product = await Product.create({
            name: 'testviCart',
            slug: `test-vi-cart-${randomUUID()}`,
            price: '30000000.00',
            stock: 2,
        })

        const productBonus = await Product.create({
            name: 'testviCartBonus',
            slug: `test-vi-cart-${randomUUID()}`,
            price: '30000000.00',
            stock: 1,
        })
        
        productIdValidBonus = productBonus.id
        productIdValid = product.id
        userIdValidA = userA.id
 
        const addCartItemA = await cartService.addItem(userIdValidA, productIdValid, 2, "test-idempotentcy-a")
        const addCartItemBonus = await cartService.addItem(userIdValidA, productIdValidBonus, 1, "test-idempotentcy-b")

        if (addCartItemA.status !== 201 || typeof addCartItemA.orderId !== 'number'){
            throw new Error("Failed to create cart item");
        }
        if (addCartItemBonus.status !== 200 || typeof addCartItemBonus.orderId !== 'number'){
            throw new Error("Failed to create cart item");
        }

        orderIdValidA = addCartItemA.orderId;
        orderIdValidBonus = addCartItemBonus.orderId;
        await productBonus.update({ stock: 0 });

        originalJwtSecret = process.env.JWT_SECRET;
    });

    afterEach(async() => {
        vi.restoreAllMocks();
        if(orderIdValidA) {
            await Order.destroy({ where: { id: orderIdValidA } });
        }
        if(orderIdValidBonus) {
            await Order.destroy({ where: { id: orderIdValidBonus} });
        }
        await Product.destroy({where: { id: productIdValid}});
        await User.destroy({where: { id: userIdValidA} })
        await Product.destroy({where: { id: productIdValidBonus}});

        if (originalJwtSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = originalJwtSecret;
        }
    });
    test("Test transaction checkout rollback when the second product insufficient", async () =>{
        let dataAddress = {
            name: 'Tuanloc',
            phone: '0123456789',
            address: '123 Lê Hồng Phong'
        }
        let dataUserForTokenA = {
            ...dataUserA,
            userId: userIdValidA
        }

        const tokenA = createTestToken(dataUserForTokenA)

        const addResponseA = await csrfAgent
            .post('/api/orders')
            .set("Cookie", `token=${tokenA}`) 
            .set("Idempotency-Key", "test-key-123")
            .send(dataAddress)
        
        expect(addResponseA.status).toBe(400)
        expect(addResponseA.body.error).toBe("testviCartBonus không đủ tồn kho")

        const findOrder = await Order.findByPk(orderIdValidA)
        expect(findOrder!.status).toBe("pending")

        const findFirstProduct = await Product.findByPk(productIdValid)
        expect(findFirstProduct!.stock).toBe(2)

        const findSecondProduct = await Product.findByPk(productIdValidBonus)
        expect(findSecondProduct!.stock).toBe(0)
    })
})