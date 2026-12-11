import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import app from "../../app.js";
import request from "supertest";
import User from "../../models/User.js";
import { Op } from 'sequelize'
import { createTestTokenAdmin } from "../helpers/auth.js";
import * as productAdminService from '../../services/productAdminService.js';
import 'dotenv/config'; 
import { sequelize, Product, ProductDescription } from '../../models/index.js';

let originalJwtSecret: string | undefined;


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
    beforeEach(() => {
        originalJwtSecret = process.env.JWT_SECRET;
    });

    afterEach(async() => {
        vi.restoreAllMocks();
        if (originalJwtSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = originalJwtSecret;
        }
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
    //
    test("Test add product with data lack of important fields", async() => {
        mockProduct.name = ''
        await expect(productAdminService.createProduct(mockProduct, image, mockDescriptions)).rejects.toThrow();

        const product = await Product.findOne({
            where: { slug: mockProduct.slug }
        });

        expect(product).toBeNull();
    })

    test("Test add product with data invalid", async() => {

        const token = createTestTokenAdmin()

        const mockProduct = {
            name: 123,
            slug: 'test-vi',
            price: '30000000.00',
            stock: 10,
            image_url: 'https://example.com/iphone.jpg',
            public_id: null,
            category_id: 4,
            createdAt: new Date(),
            updatedAt: new Date()
        };

        const record = await request(app)
            .post('/api/admin/products')
            .set('Cookie', `token=${token}`)
            .send(mockProduct)

        expect(record.status).toBe(400)
        expect(record.body.success).toBe(false)
        expect(record.body.error[0].message).toBe("Invalid input: expected string, received number")
    })
})

