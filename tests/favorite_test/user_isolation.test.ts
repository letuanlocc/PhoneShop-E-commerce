import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import Favorite from "../../models/Favorite.js";
import { addFavorite } from "../../services/favoriteService.js";
import * as favoriteService from "../../services/favoriteService.js";
import * as productAdminService from "../../services/productAdminService.js";
import app from "../../app.js";
import request from "supertest";
import { createTestToken } from "../helpers/auth.js";
import  { createMockProduct } from "../helpers/product.js";
import { randomUUID } from 'node:crypto';
import User from "../../models/User.js";
import Product from "../../models/Product.js";

let originalJwtSecret: string | undefined;
let productIdValidA: number;
let productIdValidB: number;
let userIdValidA: number;
let userIdValidB: number;
let favoriteIdValidA: number
let favoriteIdValidB: number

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

describe("Test user isolation", () => {
    beforeEach(async () => {
        originalJwtSecret = process.env.JWT_SECRET;

        const userA = await User.create(dataUserA);
        const userB = await User.create(dataUserB);

        const productA = await Product.create({
            name: 'testviCartA',
            slug: `test-vi-cart-${randomUUID()}`,
            price: '30000000.00',
            stock: 2,
        })

        userIdValidA= userA.id
        userIdValidB= userB.id

        productIdValidA = productA.id;
    });
    afterEach(async() => {
        vi.restoreAllMocks();
        await Product.destroy({ where: { id: productIdValidA} });
        await User.destroy({ where: { id: userIdValidA } })
        await User.destroy({ where: { id: userIdValidB } })
           await Favorite.destroy({where: {user_id: userIdValidA,product_id: productIdValidA}});

        if (originalJwtSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = originalJwtSecret;
        }
    })

    test("Test user isolation with the same data", async() => {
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
        //user A add favorite
        const addResponse =  await request(app)
            .post('/api/me/favorite')
            .set("Cookie", `token=${tokenA}`)
            .send({productId: productIdValidA})

        const findButYes= await Favorite.findOne({where: {user_id: userIdValidA, product_id: productIdValidA }})
        expect(findButYes).not.toBeNull()
        expect(addResponse.status).toBe(201)
        //User B remove favorite of A ?
        const deleteResponse =  await request(app)
            .delete(`/api/me/favorite/${productIdValidA}`)
            .set("Cookie", `token=${tokenB}`)

        const findCheck= await Favorite.findOne({where: {user_id: userIdValidA, product_id: productIdValidA }})
        expect(findCheck).not.toBeNull()
        expect(deleteResponse.status).toBe(404)
        const findButNo= await Favorite.findOne({where: {user_id: userIdValidB, product_id: productIdValidA }})
        expect(findButNo).toBeNull()
    })
})