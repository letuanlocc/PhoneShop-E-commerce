import { afterEach, beforeEach, describe, expect, test } from "vitest";
import app from "../../../app.js";
import request from "supertest";
import { randomUUID } from "node:crypto";
import { Product } from "../../../models/index.js";

let productId: number | undefined;
let productName: string;
let productSlug: string;

describe("Test public api", () => {
    beforeEach(async () => {
        const fixtureId = randomUUID().replaceAll("-", "");
        productName = `PublicApi${fixtureId}`;
        productSlug = `public-api-${fixtureId}`;
        const product = await Product.create({
            name: productName,
            slug: productSlug,
            price: "1000000.00",
            stock: 5,
            category_id: null
        });
        productId = product.id;
    });

    afterEach(async () => {
        if (productId !== undefined) {
            await Product.destroy({ where: { id: productId } });
            productId = undefined;
        }
    });

    test("Test public api without login and valid operations", async() => {
        //getProductDetail
        const getDetailProduct = await request(app)
            .get(`/products/${productSlug}`)
            .expect(200);
        expect(getDetailProduct.headers['content-type']).toMatch(/text\/html/);
        expect(getDetailProduct.text).toContain(productName);
        //search
        const search = await request(app)
            .get(`/?search=${encodeURIComponent(productName)}`)
            .expect(200)
        expect(search.headers['content-type']).toMatch(/text\/html/);
        expect(search.text).toContain(productName);
        })
    
    test("Test public api without login and invalid input", async() => {
        //getProductDetail
        await request(app)
            .get(`/products/missing-${randomUUID()}`)
            .expect(404);
        //search
        const search = await request(app)
            .get(`/?search=${randomUUID().replaceAll('-', '')}`)
            .expect(200)
        expect(search.text).toContain('Không có sản phẩm nào');
        })
    
});