// Quản lý sản phẩm phía admin: danh sách, chi tiết, thêm, sửa, xóa.

import { Op } from 'sequelize';
import { sequelize, Product, ProductDescription } from '../models/index.js';
import cloudinary from '../config/cloudinary.js';
import { countPages, pageOffset } from '../utils/pagination.js';

export const ADMIN_PRODUCTS_PER_PAGE = 10;

type Specification = { key: string; value: string | null };

// [{ key, value }] -> { key: value } (dạng admin.js hiển thị trong ô JSON)
const toSpecificationObject = (specifications: Specification[]) =>
    Object.fromEntries(specifications.map(specification => [specification.key, specification.value]));

// Dùng cho middleware kiểm tra form thêm sản phẩm (chạy TRƯỚC khi upload ảnh).
export const isProductNameTaken = async (name: string): Promise<boolean> =>
    (await Product.findOne({ where: { name } })) !== null;

// name: trùng tên chính xác | search: tìm gần đúng (không phân biệt hoa thường) | không có: tất cả
export const listProducts = async (filter: { name?: string; search?: string; page: number }) => {
    const { name, search, page } = filter;
    const where = name
        ? { name }
        : search
            ? { name: { [Op.iLike]: `%${search}%` } }
            : {};

    const { count, rows } = await Product.findAndCountAll({
        where,
        include: [{
            model: ProductDescription,
            as: 'descriptions',
            attributes: ['key', 'value'],
            required: false
        }],
        order: [['id', 'ASC']],
        distinct: true,
        limit: ADMIN_PRODUCTS_PER_PAGE,
        offset: pageOffset(page, ADMIN_PRODUCTS_PER_PAGE)
    });

    // Đổi mảng descriptions thành object specifications
    const products = rows.map(record => {
        const { descriptions, ...product } = record.get({ plain: true }) as Record<string, unknown> & {
            descriptions?: Specification[];
        };
        return { ...product, specifications: toSpecificationObject(descriptions || []) };
    });

    return { products, totalPages: countPages(count, ADMIN_PRODUCTS_PER_PAGE) };
};

export const findProduct = (id: string) =>
    Product.findByPk(id);

// Sản phẩm + thông số dạng object. Không có -> null.
export const getProductWithSpecifications = async (id: string) => {
    const product = await Product.findByPk(id);
    if (!product) return null;

    const specifications = await ProductDescription.findAll({
        where: { product_id: product.id },
        attributes: ['key', 'value']
    });
    return { ...product.toJSON(), specifications: toSpecificationObject(specifications) };
};

export type ProductInput = {
    name: string;
    price: string | number;
    category_id: number | null;
    stock: number;
};

// Thêm sản phẩm (ảnh đã được middleware upload sẵn, chỉ nhận url + public_id).
export const createProduct = async (
    input: ProductInput,
    image: { url?: string; publicId?: string },
    specifications: Specification[]
) => {
    const product = await Product.create({
        ...input,
        image_url: image.url,
        public_id: image.publicId
    });
    if (specifications.length > 0) {
        await ProductDescription.bulkCreate(specifications.map(specification => ({
            ...specification,
            product_id: product.id
        })));
    }
    return product;
};

// Sửa sản phẩm và thay toàn bộ thông số (trong một transaction).
export const updateProduct = (product: Product, input: ProductInput, specifications: Specification[]) =>
    sequelize.transaction(async (transaction) => {
        await product.update(input, { transaction });
        await ProductDescription.destroy({ where: { product_id: product.id }, transaction });
        if (specifications.length > 0) {
            await ProductDescription.bulkCreate(specifications.map(specification => ({
                ...specification,
                product_id: product.id
            })), { transaction });
        }
        return product;
    });

// Xóa sản phẩm (và ảnh trên Cloudinary nếu có). Không có -> false.
export const deleteProduct = async (id: string): Promise<boolean> => {
    const product = await Product.findByPk(id);
    if (!product) return false;

    if (product.public_id) {
        const cloudinaryResult = await cloudinary.uploader.destroy(product.public_id);
        if (!['ok', 'not found'].includes(cloudinaryResult.result)) {
            throw new Error(`Không thể xóa ảnh Cloudinary: ${cloudinaryResult.result}`);
        }
    }
    await product.destroy();
    return true;
};
