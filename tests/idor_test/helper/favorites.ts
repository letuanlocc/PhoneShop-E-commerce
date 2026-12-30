import { Favorite, Product } from "../../../models/index.js";
import { createIdorUsers } from "./users.js";

export async function setupFavoriteFixture() {
    const { userB, tokenA, suffix, cleanupUsers } = await createIdorUsers("idorFav");

    const productB = await Product.create({
        name: `IdorFavProduct_${suffix.slice(0, 10)}`,
        slug: `idor-fav-product-${suffix}`,
        price: "1000000.00",
        stock: 5,
        category_id: null,
    });

    await Favorite.create({
        user_id: userB.id,
        product_id: productB.id,
    });

    return {
        tokenA,
        productBId: productB.id,
        cleanup: async () => {
            await Favorite.destroy({ where: { user_id: userB.id, product_id: productB.id } });
            await Product.destroy({ where: { id: productB.id } });
            await cleanupUsers();
        },
    };
}
