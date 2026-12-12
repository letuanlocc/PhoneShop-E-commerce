import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import app from "../../../app.js";
import request from "supertest";

describe("Test public api" ,async() => {
    test("Test public api without login and valid operations", async() => {
        //getCategories
        const getDetailCate = await request(app)
            .get('/categories/4')
            .expect(200)
        expect(getDetailCate.headers['content-type']).toMatch(/text\/html/);
        expect(getDetailCate.text).toContain('OPPO Find X9s 12GB 256GB');
        expect(getDetailCate.text).not.toContain('iPhone 17 Pro');

        await request(app)
            .get('/categories/5')
            .expect(404)

    })
        
    test("Test public api without login and invalid input", async() => {;
        //getCategories
        await request(app)
            .get('/categories/100')
            .expect(404)
    })
    
})