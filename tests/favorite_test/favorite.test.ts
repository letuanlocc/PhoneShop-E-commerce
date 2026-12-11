import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import Favorite from "../../models/Favorite.js";
import { addFavorite } from "../../services/favoriteService.js";
import * as favoriteService from "../../services/favoriteService.js";
import * as productAdminService from "../../services/productAdminService.js";
import app from "../../app.js";
import request from "supertest";
import { createTestTokenUser } from "../helpers/auth.js";
import  { createMockProduct } from "../helpers/product.js";

let originalJwtSecret: string | undefined;

describe("Favorite Feature", () => {
    beforeEach(() => {
        originalJwtSecret = process.env.JWT_SECRET;
    });

    afterEach(() => {
        vi.restoreAllMocks();
        if (originalJwtSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = originalJwtSecret;
        }
    });

    // test services/favoriteService.js
    test("addFavorite creates a favorite with the expected user and product IDs", async () => {
        const createSpy = vi.spyOn(Favorite, "create").mockImplementation(async (values) => {
            return {} as Favorite;
        });

        const result = await addFavorite(7, 42);

        expect(createSpy).toHaveBeenCalledWith({ user_id: 7, product_id: 42 })

        expect(result).toEqual({
            status: 201,
            message: "Đã thêm sản phẩm vào yêu thích",
        });

    });
    //test activity stream of favorire feature
    describe('POST /api/me/favorite and DELETE /api/me/favorite/:id', ()=> {
        test('should return 201 when adding and 200 with removing favorite', async() => {
            const token = createTestTokenUser(); //gọi helpers/auth

            const findProductSpy = vi.spyOn(productAdminService, "findProduct")
                .mockResolvedValue(createMockProduct()); //gọi helpers/product

            const productId = 42

            const addFavoriteSpy = vi.spyOn(favoriteService, "addFavorite")
                .mockResolvedValue({
                    status: 201,
                    message: "Đã thêm sản phẩm vào yêu thích",
                });
            
            const removeFavoriteSpy = vi.spyOn(favoriteService, "removeFavorite")
                .mockResolvedValue({
                    status: 200,       
                    message: "Đã xóa sản phẩm yêu thích",
                })
            //test add
            const addResponse = await request(app)
                .post("/api/me/favorite")
                .set("Cookie", `token=${token}`)
                .send({ productId: 42 });
            expect(addResponse.status).toBe(201);

            //test remove
            const removeResponse = await request(app)
                .delete(`/api/me/favorite/${productId}`)
                .set("Cookie", `token=${token}`)
            expect(removeResponse.status).toBe(200);

            //check controller
            expect(findProductSpy).toHaveBeenCalledWith("42");
            expect(addFavoriteSpy).toHaveBeenCalledWith(7, 42);
            expect(removeFavoriteSpy).toHaveBeenCalledWith(7,42)
        });
    });

})
