import { expect, test, vi } from "vitest";
import Favorite from "../models/Favorite.js";
import { addFavorite } from "../services/favoriteService.js";

test("addFavorite creates a favorite with the expected user and product IDs", async () => {
    let createdValues: unknown;

    const createSpy = vi.spyOn(Favorite, "create").mockImplementation(async (values) => {
        createdValues = values;
        return {} as Favorite;
    });

    const result = await addFavorite(7, 42);

    expect(createdValues).toEqual({
        user_id: 7,
        product_id: 42,
    });
    expect(result).toEqual({
        status: 201,
        message: "Đã thêm sản phẩm vào yêu thích",
    });

    createSpy.mockRestore();
});