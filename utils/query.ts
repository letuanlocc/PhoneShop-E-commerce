// Đọc tham số trên URL (req.query) một cách an toàn.

// Lấy một tham số query dạng chuỗi (bỏ qua mảng/object như ?a[]=1).
export const queryString = (value: unknown): string | undefined =>
    typeof value === 'string' ? value : undefined;

// ?page=3 -> 3. Thiếu, sai (abc) hoặc < 1 thì về trang 1.
export const queryPage = (value: unknown): number =>
    Math.max(parseInt(queryString(value) ?? '', 10) || 1, 1);
