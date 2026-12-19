// Các trang cửa hàng phía khách. Controller chỉ đọc request, gọi catalogService và chọn view.
import type { Request, Response } from 'express';
import * as catalogService from '../../services/catalogService.js';
import * as reviewService from '../../services/reviewService.js';
import { queryPage, queryString } from '../../utils/query.js';
import * as favoriteService from '../../services/favoriteService.js';
// GET /            -> trang chủ có phân trang
// GET /?search=... -> kết quả tìm kiếm (cùng view)
const getHomePage = async (req: Request, res: Response) => {
    // Admin không xem trang khách
    if (req.user?.role === "admin") {
        return res.redirect("/admin");
    }

    const search = queryString(req.query.search)?.trim();
    if (search) {
        return renderSearchResults(req, res, search);
    }
    return renderHome(req, res);
};

const renderHome = async (req: Request, res: Response) => {
    try {
        const page = queryPage(req.query.page);
        const { productCards, total, totalPages } = await catalogService.listProductsPage(page);
        const favoriteProductIds = req.user
            ? (await favoriteService.listFavoriteById(req.user.userId)).productIds
            : [];

        // Gõ page quá lớn (vd ?page=999) thì đưa về trang cuối
        if (page > totalPages) {
            return res.redirect(`/?page=${totalPages}`);
        }

        res.render("home", {
            favoriteProductIds,
            productCards,
            user: req.user,
            search: '',
            pagination: { page, totalPages, total }
        });
    } catch (err) {
        console.error("Lỗi tại getHome:", err);
        res.status(500).send("Internal Server Error");
    }
};

const renderSearchResults = async (req: Request, res: Response, search: string) => {
    try {
        const productCards = await catalogService.searchProducts(search);
        const favoriteProductIds = req.user
            ? (await favoriteService.listFavoriteById(req.user.userId)).productIds
            : [];

        res.render("home", {
            favoriteProductIds,
            productCards,
            user: req.user,
            search
        });
    } catch (error) {
        console.error("Lỗi tìm kiếm sản phẩm:", error);
        return res.status(500).json({
            error: "Lỗi hệ thống khi tìm kiếm"
        });
    }
};

// GET /categories/:id?page=
const getCategoryPage = async (req: Request, res: Response) => {
    try {
        const page = queryPage(req.query.page);
        const categoryId = Number(req.params.id);

        const data = await catalogService.getCategoryPage(categoryId, page);
        if (!data) {
            return res.status(404).send("Không tìm thấy category");
        }

        // Gõ page quá lớn (vd ?page=999) thì đưa về trang cuối của danh mục này
        if (page > data.totalPages) {
            return res.redirect(`/categories/${categoryId}?page=${data.totalPages}`);
        }

        const favoriteProductIds = req.user
            ? (await favoriteService.listFavoriteById(req.user.userId)).productIds
            : [];

        res.render("category", {
            category: data.category,
            productCards: data.productCards,
            favoriteProductIds,
            user: req.user,
            pagination: { page, totalPages: data.totalPages },
            pageBase: `/categories/${categoryId}?`
        });
    } catch (error) {
        console.log(error);
        res.status(500).send("Server error");
    }
};

// GET /products/:slug
const getProductPage = async (req: Request, res: Response) => {
    try {
        const detail = await catalogService.getProductDetail(String(req.params.slug));
        if (!detail) {
            return res.status(404).json({
                error: "Not found"
            });
        }

        // Chức năng đánh giá chưa làm: luôn là danh sách rỗng
        const reviews: reviewService.ReviewLike[] = [];
        const favoriteProductIds = req.user
            ? (await favoriteService.listFavoriteById(req.user.userId)).productIds
            : [];

        res.render('product-detail', {
            product: detail.product,
            favoriteProductIds,
            user: req.user,
            inStock: detail.inStock,
            specificationRows: detail.specificationRows,
            reviews,
            reviewSummary: reviewService.summarizeReviews(reviews)
        });
    } catch (error) {
        return res.status(500).json({
            error: "Lỗi hệ thống khi tìm kiếm danh mục"
        });
    }
};


export { getHomePage, getCategoryPage, getProductPage};
