import Favorite  from '../models/Favorite.js';
import Product from '../models/Product.js';

export const addFavorite = async(userId: number, productId: number) => {

    const find = await Favorite.findOne({
        where: {
            user_id: userId,
            product_id: productId,
        }
    }) 
    if(find){
        return {status : 400, message: "Đã thêm sản phẩm vào yêu thích rồi", }
    }

    await Favorite.create({user_id: userId, product_id: productId})

    return {
        status: 201,       
        message: "Đã thêm sản phẩm vào yêu thích",
    };
}


export const listFavoriteById = async(userId: number) => {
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
//user isolation
export const removeFavorite = async(userId: number, productId: number) => {
    const deletedCount = await Favorite.destroy({
       where: { user_id: userId, product_id: productId }
    })

    if (deletedCount === 0) {
        return { status: 404, message: "Không tìm thấy sản phẩm yêu thích" };
    }

    return {
        status: 200,       
        message: "Đã xóa sản phẩm yêu thích",
    };
}

export const listFavoriteByProduct = async(userId: number) => {
    const favorites = await Favorite.findAll({
        where: ({
            user_id: userId,
        }),
        include: [
            {
                model: Product,
                as: 'Product',
                attributes: ['id', 'name', 'slug', 'price', 'image_url'],
            }
        ]
    })

    return favorites.map(favorite => favorite.Product);
}