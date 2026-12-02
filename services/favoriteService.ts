import Favorite  from '../models/Favorite.js';

export const addFavorite = async(userId: number, productId: number) => {
    await Favorite.create({
        user_id: userId,
        product_id: productId,
    })

    return {
        status: 201,       
        message: "Đã thêm sản phẩm vào yêu thích",
    };
}


export const listFavorite = async(userId: number) => {
    const getProductId = await Favorite.findAll({
        where: ({
            user_id: userId,
        }),

        attributes: ['product_id']
    })

    const productIds: number[] = getProductId.map(
        favorite => favorite.product_id
    );
    return {
        productIds 
    };
}

export const removeFavorite = async(userId: number, productId: number) => {
    await Favorite.destroy({
       where: { user_id: userId, product_id: productId }
    })

    return {
        status: 200,       
        message: "Đã xóa sản phẩm yêu thích",
    };
}