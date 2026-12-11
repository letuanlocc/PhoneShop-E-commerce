import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import app from "../../app.js";
import request from "supertest";
import User from "../../models/User.js";
import { Op } from 'sequelize'
import { createTestToken } from "../helpers/auth.js";
import * as cartService from "../../services/cartService.js";
import jwt from "jsonwebtoken";
import 'dotenv/config'; 


describe("Test public api" ,async() => {
    test("Test public api without login and valid operations", async() => {
        //getProductDetail
        const getDetailProduct = await request(app)
            .get('/products/iphone-17-pro-256gb-chinh-hang-2')
            .expect(200);
        expect(getDetailProduct.headers['content-type']).toMatch(/text\/html/);
        expect(getDetailProduct.text).toContain('iPhone 17 Pro 256GB | Chính hãng');
        expect(getDetailProduct.text).not.toContain('OPPO Find X9s 12GB 256GB');

        //getCategories
        const getDetailCate = await request(app)
            .get('/categories/4')
            .expect(200)
        expect(getDetailCate.headers['content-type']).toMatch(/text\/html/);
        expect(getDetailCate.text).toContain('OPPO Find X9s 12GB 256GB');
        expect(getDetailCate.text).not.toContain('iPhone 17 Pro');
        //search
        const search = await request(app)
            .get('/?search=vivo')
            .expect(200)
        expect(search.headers['content-type']).toMatch(/text\/html/);
        expect(search.text).toContain('vivo-y28-8gb-256gb-23');
        expect(search.text).not.toContain('iPhone 17 Pro');
        })
    
    test("Test public api without login and invalid input", async() => {
        //getProductDetail
        await request(app)
            .get('/products/test-vi')
            .expect(404);
        //getCategories
        await request(app)
            .get('/categories/100')
            .expect(404)
        //search
        const search = await request(app)
            .get('/?search=test')
            .expect(200)
        expect(search.text).toContain('Không có sản phẩm nào');
        })
    
})