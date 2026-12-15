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
let productIdValid: number;
let userIdValid: number;

let dataUser = {
    username: 'test-userA-update-cart',
    email: `${randomUUID()}@example.com`,
    password: 'test-password',
    role: 'customer'
}

describe("Favorite Feature", async() => {
    beforeEach(async() => {
        const user = await User.create(dataUser);

        const product = await Product.create({
            name: 'testviCart',
            slug: `test-vi-cart-${randomUUID()}`,
            price: '30000000.00',
            stock: 2,
        })

        productIdValid = product.id
        userIdValid = user.id

        originalJwtSecret = process.env.JWT_SECRET;
    });

    afterEach(async() => {
        vi.restoreAllMocks();
        await Product.destroy({where: { id: productIdValid}});
        await User.destroy({where: { id: userIdValid} })
        await Favorite.destroy({where: {user_id: userIdValid,product_id: productIdValid}});
        if (originalJwtSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = originalJwtSecret;
        }
    });

    // test services/favoriteService.js
    test("DB-backed add/remove", async () => {
        let dataUserForToken = {
            ...dataUser,
            userId: userIdValid
        }

        const token = createTestToken(dataUserForToken)

        const addResponse =  await request(app)
            .post('/api/me/favorite')
            .set("Cookie", `token=${token}`)
            .send({productId: productIdValid})
        const findButYes= await Favorite.findOne({where: {user_id: userIdValid, product_id: productIdValid }})
        expect(findButYes).not.toBeNull()

        const deleteResponse =  await request(app)
            .delete(`/api/me/favorite/${productIdValid}`)
            .set("Cookie", `token=${token}`)

        expect(addResponse.status).toBe(201)
        expect(deleteResponse.status).toBe(200)

        const findButNo= await Favorite.findOne({where: {user_id: userIdValid, product_id: productIdValid }})
        expect(findButNo).toBeNull()
    })

    test("Test duplicate add", async() => {
        let dataUserForToken = {
            ...dataUser,
            userId: userIdValid
        }

        const token = createTestToken(dataUserForToken)

        const addResponse1 =  await request(app)
            .post('/api/me/favorite')
            .set("Cookie", `token=${token}`)
            .send({productId: productIdValid})

        const findButYes= await Favorite.findOne({where: {user_id: userIdValid, product_id: productIdValid }})
        expect(findButYes).not.toBeNull()

        const addResponse2 =  await request(app)
            .post('/api/me/favorite')
            .set("Cookie", `token=${token}`)
            .send({productId: productIdValid})
        
        const findCheck= await Favorite.count({where: {user_id: userIdValid, product_id: productIdValid }})
        expect(findCheck).toBe(1)
        expect(addResponse2.body.message).toBe("Đã thêm sản phẩm vào yêu thích rồi")
        expect(addResponse2.status).toBe(400)
    })

    test("Test product invalid when add", async() => {
        let dataUserForToken = {
            ...dataUser,
            userId: userIdValid
        }

        const token = createTestToken(dataUserForToken)

        const addResponse1 =  await request(app)
            .post('/api/me/favorite')
            .set("Cookie", `token=${token}`)
            .send({productId: 1000})

        expect(addResponse1.status).toBe(404)
    })

    test("Test product invalid when remove", async() => {
        let dataUserForToken = {
            ...dataUser,
            userId: userIdValid
        }

        const token = createTestToken(dataUserForToken)

        const addResponse1 =  await request(app)
            .delete(`/api/me/favorite/${10000}`)
            .set("Cookie", `token=${token}`)

        expect(addResponse1.status).toBe(404)
    })

    test("Test product empty when remove", async() => {
        let dataUserForToken = {
            ...dataUser,
            userId: userIdValid
        }
        const id = {}
        const token = createTestToken(dataUserForToken)

        const addResponse1 =  await request(app)
            .delete(`/api/me/favorite/${id}`)
            .set("Cookie", `token=${token}`)

        expect(addResponse1.status).toBe(400)
    })

})
