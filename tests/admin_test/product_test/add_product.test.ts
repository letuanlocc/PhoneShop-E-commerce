import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import app from "../../../app.js";
import request from "supertest";
import { randomUUID } from 'node:crypto';
import { createTestTokenAdmin } from "../../helpers/auth.js";
import * as productAdminService from '../../../services/productAdminService.js';
import 'dotenv/config'; 
import { sequelize, Category, Product, ProductDescription } from '../../../models/index.js';
import { createCsrfAgent } from "../../helpers/csrf.js";

let originalJwtSecret: string | undefined;
let csrfAgent: Awaited<ReturnType<typeof createCsrfAgent>>;


const mockProduct = {
    name: 'testVi',
    slug: 'test-vi',
    price: '30000000.00',
    stock: 10,
    image_url: 'https://example.com/iphone.jpg',
    public_id: null,
    category_id: null,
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

let createdProductId: number | undefined;
let createdCategoryId: number | undefined;

describe("Test product with admin", () =>{
    beforeEach(async () => {
        csrfAgent = await createCsrfAgent();
        originalJwtSecret = process.env.JWT_SECRET;
    });

    afterEach(async() => {
        vi.restoreAllMocks();
        if (originalJwtSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = originalJwtSecret;
        }
        if (createdProductId !== undefined) {
            await Product.destroy({ where: { id: createdProductId } });
            createdProductId = undefined;
        }
        if (createdCategoryId !== undefined) {
            await Category.destroy({ where: { id: createdCategoryId } });
            createdCategoryId = undefined;
        }
    })
    test("Test add product with data valid", async() => {

        const product = await productAdminService.createProduct(mockProduct,image,mockDescriptions);
        createdProductId = product.id;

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
        const invalidProduct = { ...mockProduct, name: '' };
        await expect(productAdminService.createProduct(invalidProduct, image, mockDescriptions)).rejects.toThrow();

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

        const record = await csrfAgent
            .post('/api/admin/products')
            .set('Cookie', `token=${token}`)
            .send(mockProduct)

        expect(record.status).toBe(400)
        expect(record.body.success).toBe(false)
        expect(record.body.error[0].message).toBe("Invalid input: expected string, received number")
    })

    test("Test add product successfully through admin route", async() => {
        const category = await Category.create({
            name: `Product test ${randomUUID().slice(0, 8)}`
        });
        createdCategoryId = category.id;

        const name = `Product route test ${randomUUID()}`;
        const token = createTestTokenAdmin();
        const record = await csrfAgent
            .post('/api/admin/products')
            .set('Cookie', `token=${token}`)
            .field('name', name)
            .field('price', '12990000')
            .field('stock', '3')
            .field('category_id', String(category.id))
            .field('specifications', JSON.stringify({ Storage: '256 GB' }));

        expect(record.status).toBe(201);
        expect(record.body.data.name).toBe(name);

        createdProductId = record.body.data.id;
        const savedProduct = await Product.findByPk(createdProductId);
        expect(savedProduct?.category_id).toBe(category.id);
        expect(savedProduct?.stock).toBe(3);

        const savedDescription = await ProductDescription.findOne({
            where: { product_id: createdProductId, key: 'Storage' }
        });
        expect(savedDescription?.value).toBe('256 GB');
    })
})

