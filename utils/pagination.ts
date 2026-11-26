// Tính toán phân trang dùng chung.

// Tổng số trang; luôn >= 1 để trang rỗng vẫn có "trang 1".
export const countPages = (totalItems: number, pageSize: number): number =>
    Math.max(Math.ceil(totalItems / pageSize), 1);

// Số bản ghi cần bỏ qua để tới trang `page` (dùng cho offset của Sequelize).
export const pageOffset = (page: number, pageSize: number): number =>
    (page - 1) * pageSize;
