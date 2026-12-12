import { afterEach, beforeEach, describe, expect, test } from "vitest";
import app from "../../../app.js";
import request from "supertest";
import { randomUUID } from "node:crypto";
import { Category, Product } from "../../../models/index.js";

let categoryId: number | undefined;
let productId: number | undefined;
let productName: string;

describe("Test public api", () => {
    beforeEach(async () => {
        const fixtureId = randomUUID().replaceAll("-", "");
        const category = await Category.create({
            name: `Public${fixtureId.slice(0, 12)}`
        });
        categoryId = category.id;
        productName = `PublicCategoryProduct${fixtureId}`;
        const product = await Product.create({
            name: productName,
            slug: `public-category-${fixtureId}`,
            price: "1000000.00",
            stock: 5,
            category_id: category.id
        });
        productId = product.id;
    });

    afterEach(async () => {
        if (productId !== undefined) {
            await Product.destroy({ where: { id: productId } });
            productId = undefined;
        }
        if (categoryId !== undefined) {
            await Category.destroy({ where: { id: categoryId } });
            categoryId = undefined;
        }
    });

    test("Test public api without login and valid operations", async() => {
        //getCategories
        const getDetailCate = await request(app)
            .get(`/categories/${categoryId}`)
            .expect(200)
        expect(getDetailCate.headers['content-type']).toMatch(/text\/html/);
        expect(getDetailCate.text).toContain(productName);

        await request(app)
            .get(`/categories/${categoryId! + 1000000}`)
            .expect(404)

    })
        
    test("Test public api without login and invalid input", async() => {;
        //getCategories
        await request(app)
            .get(`/categories/${categoryId! + 1000000}`)
            .expect(404)
    })
    
});