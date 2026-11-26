// Nghiệp vụ xem sản phẩm phía khách: trang chủ, tìm kiếm, danh mục, chi tiết.
// Chỉ truy vấn DB và chuẩn bị dữ liệu cho view; không biết gì về req/res.

import { Op } from 'sequelize';
import { Category, Product, ProductDescription } from '../models/index.js';
import { parseSearchQuery, buildTokenCondition } from './productSearch.js';
import { countPages, pageOffset } from '../utils/pagination.js';

export const PRODUCTS_PER_PAGE = 12;

// Kèm 2 cột key/value của bảng thông số (dùng cho thông số nổi bật trên thẻ sản phẩm)
const includeDescriptions = {
    model: ProductDescription,
    as: 'descriptions',
    attributes: ['key', 'value'],
    required: false
};

// ---------- Dữ liệu cho thẻ sản phẩm (views/partials/product-card.ejs) ----------

export type ProductCard = {
    product: Product;
    highlights: (string | null)[];   // thông số nổi bật: kích thước màn hình, bộ nhớ trong (nếu có)
};

const HIGHLIGHT_KEYS = ["Kích thước màn hình", "Bộ nhớ trong"];

const toProductCard = (product: Product): ProductCard => {
    const specifications = product.descriptions || [];
    const highlights = HIGHLIGHT_KEYS
        .map(key => specifications.find(spec => spec.key.includes(key)))
        .filter(spec => spec !== undefined)
        .map(spec => spec.value);
    return { product, highlights };
};

// ---------- Trang chủ / tìm kiếm / danh mục ----------

// Một trang sản phẩm của trang chủ.
export const listProductsPage = async (page: number) => {
    const { count, rows: products } = await Product.findAndCountAll({
        include: [includeDescriptions],
        distinct: true,                         // đếm số sản phẩm, không đếm số dòng sau JOIN
        order: [['id', 'ASC']],                 // thứ tự cố định thì chia trang mới ổn định
        limit: PRODUCTS_PER_PAGE,
        offset: pageOffset(page, PRODUCTS_PER_PAGE)
    });
    return { productCards: products.map(toProductCard), total: count, totalPages: countPages(count, PRODUCTS_PER_PAGE) };
};

// Tìm sản phẩm theo chuỗi người dùng gõ (xem services/productSearch.ts để biết cách phân tích).
export const searchProducts = async (search: string): Promise<ProductCard[]> => {
    const tokens = parseSearchQuery(search);
    if (tokens.length === 0) return [];

    const products = await Product.findAll({
        where: { [Op.and]: tokens.map(buildTokenCondition) },
        include: [
            { model: Category, attributes: ['id', 'name'], required: false },  // cần cho điều kiện $Category.name$
            includeDescriptions
        ],
        attributes: ['id', 'name', 'slug', 'price', 'stock', 'image_url', 'category_id'],
        order: [['id', 'ASC']]
    });
    return products.map(toProductCard);
};

// Danh mục + một trang sản phẩm của nó. Không có danh mục -> null.
export const getCategoryPage = async (categoryId: number, page: number) => {
    const category = await Category.findByPk(categoryId);
    if (!category) return null;

    const { count, rows: products } = await Product.findAndCountAll({
        where: { category_id: categoryId },
        order: [['id', 'ASC']],
        limit: PRODUCTS_PER_PAGE,
        offset: pageOffset(page, PRODUCTS_PER_PAGE)
    });
    return { category, productCards: products.map(toProductCard), totalPages: countPages(count, PRODUCTS_PER_PAGE) };
};

// ---------- Trang chi tiết ----------

// Sản phẩm theo slug + bảng thông số đã tách dòng. Không có -> null.
export const getProductDetail = async (slug: string) => {
    const product = await Product.findOne({ where: { slug } });
    if (!product) return null;

    const productDescriptions = await ProductDescription.findAll({
        where: { product_id: product.id },
        attributes: ['key', 'value']
    });

    // Một giá trị thông số có thể gồm nhiều ý, ngăn bởi xuống dòng, ";" hoặc "|" -> mỗi ý một dòng
    const specificationRows = productDescriptions.map(specification => ({
        key: specification.key,
        lines: String(specification.value ?? '').split(/\r?\n|;|\|/).map(part => part.trim()).filter(Boolean)
    }));

    // Không có thông tin tồn kho thì coi như còn hàng
    const inStock = product.stock === undefined || product.stock === null || product.stock > 0;

    return { product, specificationRows, inStock };
};
