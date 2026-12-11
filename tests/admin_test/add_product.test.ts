import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import app from "../../app.js";
import request from "supertest";
import User from "../../models/User.js";
import { Op } from 'sequelize'
import { createTestToken } from "../helpers/auth.js";
import * as productAdminService from '../../services/productAdminService.js';
import 'dotenv/config'; 
import { sequelize, Product, ProductDescription } from '../../models/index.js';

const mockProduct = {
    name: 'testVi',
    slug: 'test-vi',
    price: '30000000.00',
    stock: 10,
    image_url: 'https://example.com/iphone.jpg',
    public_id: null,
    category_id: 4,
    createdAt: new Date(),
    updatedAt: new Date()
};

const mockDescriptions = [
    {
        key: 'Màn hình',
        value: '6.3 inch OLED'
    },
];

const image = {
    url: 'https://example.com/test.jpg',
    publicId: 'test-image-123'
};

describe("Test product with admin", () =>{
    afterEach(async() => {
        const product = await Product.findOne({
            where: {
                [Op.or]: [{ name: "testVi" },{ slug: "test-vi" }],
            }, include: [{
                model: ProductDescription,
                as: 'descriptions'
            }]
            
        });

        await product?.destroy()
    })
    test("Test add product with data valid", async() => {

        const product = await productAdminService.createProduct(mockProduct,image,mockDescriptions);

        expect(product.id).toBeDefined();
        expect(product.name).toBe('testVi');
        expect(product.slug).toBe('test-vi');

        const savedProduct = await Product.findByPk(product.id, {
            include: [{
                model: ProductDescription,
                as: 'descriptions'
            }]
        });

        expect(savedProduct).not.toBeNull();
        expect(savedProduct!.descriptions).toHaveLength(1);
    })
})