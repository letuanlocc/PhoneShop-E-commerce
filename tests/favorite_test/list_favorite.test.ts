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
let favoriteIdValid: number

let dataUser = {
    username: 'test-userA-update-cart',
    email: `${randomUUID()}@example.com`,
    password: 'test-password',
    role: 'customer'
}

describe("Test list favorite", () => {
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

        const favorite = await Favorite.create({
            user_id: userIdValid,
            product_id: productIdValid,
        });

        favoriteIdValid = favorite.id
        originalJwtSecret = process.env.JWT_SECRET;
    });

    afterEach(async() => {
        vi.restoreAllMocks();
        await Product.destroy({where: { id: productIdValid}});
        await User.destroy({where: { id: userIdValid} })
        await Favorite.destroy({where: { id: favoriteIdValid } })
        if (originalJwtSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = originalJwtSecret;
        }
    });
    test("Test list favorite with return product with happy-path", async() => {
        const result = await favoriteService.listFavoriteByProduct(userIdValid) 
        
        expect(result).toHaveLength(1);
        //return right data
        expect(result[0]).toMatchObject({
            id: productIdValid,
            name: 'testviCart',
        });

    })
    test("Test list favorite but return product Id", async() => {
        const result = await favoriteService.listFavoriteById(userIdValid) 
        
        //Get the right data with a valid productIdValid that has already been created
        expect(result.productIds[0]).toBe(productIdValid)

    })
})