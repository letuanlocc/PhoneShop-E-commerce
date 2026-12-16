import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import app from "../../app.js";
import request from "supertest";
import User from "../../models/User.js";
import { Op } from 'sequelize'
import { createTestToken } from "../helpers/auth.js";
import * as cartService from "../../services/cartService.js";
import jwt from "jsonwebtoken";
import 'dotenv/config'; 
import { randomUUID } from 'node:crypto';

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