import type { Response } from 'express';

// Kết quả của một thao tác nghiệp vụ: `status` là mã HTTP sẽ trả về.
// Có `error` thì là lỗi; ngược lại toàn bộ object được trả cho client.
export type ServiceResult = {
    status: number;
    error?: string;
    [key: string]: unknown;
};

// Gửi ServiceResult về client:
//   lỗi       -> { error }
//   thành công -> nguyên object (gồm cả status, message, ...)
export const sendResult = (res: Response, result: ServiceResult) => {
    if (result.error) {
        return res.status(result.status).json({ error: result.error });
    }
    return res.status(result.status).json(result);
};
