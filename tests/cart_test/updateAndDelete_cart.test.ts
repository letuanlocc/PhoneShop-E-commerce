import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"
import User from "../../models/User.js";
import * as cartService from "../../services/cartService.js";
import 'dotenv/config'; 
import Product from "../../models/Product.js";
import Order from "../../models/Order.js";
import { randomUUID } from 'node:crypto';
import request from "supertest";
import app from "../../app.js";
import { createTestToken } from "../helpers/auth.js";
import OrderItem from "../../models/OrderItem.js";
import { createCsrfAgent } from "../helpers/csrf.js";


let originalJwtSecret: string | undefined;
let csrfAgent: Awaited<ReturnType<typeof createCsrfAgent>>;
let productIdValid: number;
let userIdValid: number;
let orderIdValid: number;

let dataUser = {
    username: 'test-user-update-cart',
    email: `${randomUUID()}@example.com`,
    password: 'test-password',
    role: 'customer'
}


describe("Test update and delete cart", () =>{
    beforeEach(async () => {
        csrfAgent = await createCsrfAgent();
        originalJwtSecret = process.env.JWT_SECRET;
        const user = await User.create(dataUser);
        const product = await Product.create({
            name: 'testviCart',
            slug: `test-vi-cart-${randomUUID()}`,
            price: '30000000.00',
            stock: 2,
        })
        userIdValid= user.id
        productIdValid = product.id;

        const addCartItem = await cartService.addItem(userIdValid, productIdValid, 1, "test-idempotentcy")

        if (addCartItem.status !== 201 || typeof addCartItem.orderId !== 'number'){
            throw new Error("Failed to create cart item");
        }

        orderIdValid = addCartItem.orderId;
    });
    afterEach(async() => {
        vi.restoreAllMocks();
        if(orderIdValid) {
            await Order.destroy({ where: { id: orderIdValid } });
        }
        await Product.destroy({ where: { id: productIdValid} });
        await User.destroy({ where: { id: userIdValid } })
        if (originalJwtSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = originalJwtSecret;
        }
    })
    test("Test update a product to an existing cart when the product is in stock and when stock is insufficent.", async() =>{
         let dataUserForToken = {
                    ...dataUser,
                    userId: userIdValid
                }
        const token = createTestToken(dataUserForToken)
            
        const responseOk = await csrfAgent
            .patch(`/api/cart/items/${productIdValid}`)
            .set("Cookie", `token=${token}`)
            .send({
                productId: productIdValid,
                quantity: 2
            });

        const findOrder = await Order.findOne({
            where: {user_id: userIdValid},
            include: [{
                model: OrderItem,
                attributes: ["quantity"]
            }]
        })
        const items = findOrder?.OrderItems ?? [];

        expect(items[0]?.quantity).toBe(2)
        expect(findOrder!.total_amount).toBe("60000000.00")
        expect(responseOk.status).toBe(200)
        expect(responseOk.body.message).toBe("Đã cập nhật giỏ hàng")


        const responseFail = await csrfAgent
            .patch(`/api/cart/items/${productIdValid}`)
            .set("Cookie", `token=${token}`)
            .send({
                productId: productIdValid,
                quantity: 4
            });

        const findOrderItem = await OrderItem.findOne({
            where: {order_id: orderIdValid, product_id: productIdValid}
        })
        expect(responseFail.status).toBe(400)
        expect(findOrderItem?.quantity).toBe(2) //unchanged
        expect(responseFail.body.error).toBe("Số lượng sản phẩm đã chọn lớn hơn số lượng tồn kho")
    })

    test("Test delete thread", async() => {
        let dataUserForToken = {
            ...dataUser,
            userId: userIdValid
        }
        const token = createTestToken(dataUserForToken)

        const responseOk = await csrfAgent
            .delete(`/api/cart/items/${productIdValid}`)
            .set("Cookie", `token=${token}`)
            .send({
                productId: productIdValid,
                quantity: 0
            });
        const find = await Order.findOne({
            where: {user_id: userIdValid}
        })
        expect(find).toBeNull()
        expect(responseOk.status).toBe(200)
        expect(responseOk.body.message).toBe("Đã xóa giỏ hàng")

    })
})
