import type { AuthUser } from './auth.js';

declare global {
    namespace Express {
        interface Request {
            user?: AuthUser | null;    // người đang đăng nhập, gắn bởi middleware/authMiddleware
            imageUrl?: string;         // gắn bởi middleware/cloudinaryMiddleware
            publicId?: string;
        }
    }
}

export {};
