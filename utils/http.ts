import type { Request, Response } from 'express';

// Dùng tạm cho các API chưa viết logic.
export const notImplemented = (req: Request, res: Response) => {
    return res.status(501).json({ error: "Chức năng này chưa được xử lý" });
};
