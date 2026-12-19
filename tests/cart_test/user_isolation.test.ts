import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"
import User from "../../models/User.js";
import * as cartService from "../../services/cartService.js";
import 'dotenv/config'; 
import Product from "../../models/Product.js";
import Order from "../../models/Order.js";
import { randomUUID } from 'node:crypto';
import request from "supertest";
import app from "../../app.js";
import { createTestToken } from "../helpers/auth.js";
import OrderItem from "../../models/OrderItem.js";
import { createCsrfAgent } from "../helpers/csrf.js";


let originalJwtSecret: string | undefined;
let csrfAgent: Awaited<ReturnType<typeof createCsrfAgent>>;
let productIdValidA: number;
let productIdValidB: number;
let userIdValidA: number;
let userIdValidB: number;
let orderIdValidA: number;
let orderIdValidB: number;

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

describe("Test user isolation different order cart", () =>{
    beforeEach(async () => {
        csrfAgent = await createCsrfAgent();
        originalJwtSecret = process.env.JWT_SECRET;

        const userA = await User.create(dataUserA);
        const userB = await User.create(dataUserB);

        const productA = await Product.create({
            name: 'testviCartA',
            slug: `test-vi-cart-${randomUUID()}`,
            price: '30000000.00',
            stock: 2,
        })

        const productB = await Product.create({
            name: 'testviCartB',
            slug: `test-vi-cart-${randomUUID()}`,
            price: '67000000.00',
            stock: 2,
        })

        userIdValidA= userA.id
        userIdValidB= userB.id

        productIdValidA = productA.id;
        productIdValidB = productB.id;

        const addCartItemA = await cartService.addItem(userIdValidA, productIdValidA, 1, "test-idempotentcy")
        const addCartItemB = await cartService.addItem(userIdValidB, productIdValidB, 1, "test-idempotentcy")

        if (addCartItemA.status !== 201 || typeof addCartItemA.orderId !== 'number'){
            throw new Error("Failed to create cart item A");
        }

        if (addCartItemB.status !== 201 || typeof addCartItemB.orderId !== 'number'){
            throw new Error("Failed to create cart item A");
        }

        orderIdValidA = addCartItemA.orderId;
        orderIdValidB = addCartItemB.orderId;

    });
    afterEach(async() => {
        vi.restoreAllMocks();
        await Product.destroy({ where: { id: productIdValidA} });
        await Product.destroy({ where: { id: productIdValidB} });
        await User.destroy({ where: { id: userIdValidA } })
        await User.destroy({ where: { id: userIdValidB } })
        if(orderIdValidA) {
            await Order.destroy({ where: { id: orderIdValidA } });
        }
        if(orderIdValidB) {
            await Order.destroy({ where: { id: orderIdValidB } });
        }
        if (originalJwtSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = originalJwtSecret;
        }
    })
    test("Test user isolation but they order different product", async() =>{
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
        const responseOk = await csrfAgent
            .patch(`/api/cart/items/${productIdValidA}`)
            .set("Cookie", `token=${tokenA}`)
            .send({
                productId: productIdValidA,
                quantity: 1
            });
        
        const reponseIsolation = await csrfAgent
            .patch(`/api/cart/items/${productIdValidA}`)
            .set("Cookie", `token=${tokenB}`)
            .send({
                productId: productIdValidA,
                quantity: 2
            });
        
        const cartA = await Order.findByPk(orderIdValidA, {
            include: [{
                model: OrderItem,
                attributes: ["quantity"]
            }]
        });

        const itemsA = cartA?.OrderItems ?? [];
        
        expect(reponseIsolation.status).toBe(404)
        expect(responseOk.status).toBe(200)

        expect(itemsA[0]?.quantity).toBe(1)
        expect(cartA!.total_amount).toBe("30000000.00")

        expect(responseOk.body.message).toBe("Đã cập nhật giỏ hàng")

    })
})

describe("Test user isolation same order cart", () =>{
    beforeEach(async () => {
        csrfAgent = await createCsrfAgent();
        originalJwtSecret = process.env.JWT_SECRET;

        const userA = await User.create(dataUserA);
        const userB = await User.create(dataUserB);

        const productA = await Product.create({
            name: 'testviCartA',
            slug: `test-vi-cart-${randomUUID()}`,
            price: '30000000.00',
            stock: 2,
        })

        const productB = await Product.create({
            name: 'testviCartB',
            slug: `test-vi-cart-${randomUUID()}`,
            price: '67000000.00',
            stock: 2,
        })

        userIdValidA= userA.id
        userIdValidB= userB.id

        productIdValidA = productA.id;
        productIdValidB = productB.id;

        const addCartItemA = await cartService.addItem(userIdValidA, productIdValidA, 1, "test-idempotentcy")
        const addCartItemB = await cartService.addItem(userIdValidB, productIdValidA, 1, "test-idempotentcy")

        if (addCartItemA.status !== 201 || typeof addCartItemA.orderId !== 'number'){
            throw new Error("Failed to create cart item A");
        }

        if (addCartItemB.status !== 201 || typeof addCartItemB.orderId !== 'number'){
            throw new Error("Failed to create cart item A");
        }

        orderIdValidA = addCartItemA.orderId;
        orderIdValidB = addCartItemB.orderId;

    });
    afterEach(async() => {
        vi.restoreAllMocks();
        await Product.destroy({ where: { id: productIdValidA} });
        await Product.destroy({ where: { id: productIdValidB} });
        await User.destroy({ where: { id: userIdValidA } })
        await User.destroy({ where: { id: userIdValidB } })
        if(orderIdValidA) {
            await Order.destroy({ where: { id: orderIdValidA } });
        }
        if(orderIdValidB) {
            await Order.destroy({ where: { id: orderIdValidB } });
        }
        if (originalJwtSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = originalJwtSecret;
        }
    })
    test("Test user isolation but they order different product", async() =>{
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
        const responseOk = await csrfAgent
            .patch(`/api/cart/items/${productIdValidA}`)
            .set("Cookie", `token=${tokenA}`)
            .send({
                productId: productIdValidA,
                quantity: 1
            });
        
        const reponseIsolation = await csrfAgent
            .patch(`/api/cart/items/${productIdValidA}`)
            .set("Cookie", `token=${tokenB}`)
            .send({
                productId: productIdValidA,
                quantity: 2
            });
        
        const cartA = await Order.findByPk(orderIdValidA, {
            include: [{
                model: OrderItem,
                attributes: ["quantity"]
            }]
        });
        const cartB = await Order.findByPk(orderIdValidB, {
            include: [{
                model: OrderItem,
                attributes: ["quantity"]
            }]
        });

        const itemsB = cartB?.OrderItems ?? [];
        const itemsA = cartA?.OrderItems ?? [];
        
        expect(reponseIsolation.status).toBe(200)
        expect(responseOk.status).toBe(200)

        expect(itemsA[0]?.quantity).toBe(1)
        expect(itemsB[0]?.quantity).toBe(2)

        expect(cartA!.total_amount).toBe("30000000.00")
        expect(cartB?.total_amount).toBe("60000000.00");

        expect(itemsA).toHaveLength(1);
        expect(itemsB).toHaveLength(1);
        
        expect(responseOk.body.message).toBe("Đã cập nhật giỏ hàng")

    })
})