// Danh mục sản phẩm: menu header (mọi trang) và quản lý phía admin.

import { Category } from '../models/index.js';

// Trang admin: sắp theo id
export const listCategories = () =>
    Category.findAll({ order: [['id', 'ASC']] });

// Menu header: giữ thứ tự mặc định của DB như trước (không ORDER BY)
export const listCategoriesForMenu = () =>
    Category.findAll();

export const findCategory = (id: string) =>
    Category.findByPk(id);

export const findCategoryByName = (name: string) =>
    Category.findOne({ where: { name } });

export const createCategory = (name: string) =>
    Category.create({ name });

// Xóa danh mục. Không tìm thấy -> false.
// (Sản phẩm thuộc danh mục giữ lại với category_id = NULL, theo quan hệ trong models/index.ts.)
export const deleteCategory = async (id: string): Promise<boolean> => {
    const category = await Category.findByPk(id);
    if (!category) return false;
    await category.destroy();
    return true;
};
