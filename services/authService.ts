// Đăng ký / đăng nhập: kiểm tra tài khoản, băm mật khẩu, tạo JWT.

import bcrypt from 'bcrypt';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { User } from '../models/index.js';
import type { AuthUser } from '../types/auth.js';

// Tạo tài khoản mới. Email đã tồn tại -> false (không tạo).
export const registerUser = async (input: { username: string; email: string; password: string }): Promise<boolean> => {
    const existingUser = await User.findOne({ where: { email: input.email } });
    if (existingUser) return false;

    const hashPassword = await bcrypt.hash(input.password, 10);
    await User.create({
        username: input.username,
        email: input.email,
        password: hashPassword,
    });
    return true;
};

const DUMMY_HASH = process.env.DUMMY_PASSWORD_HASH!

// Kiểm tra email + mật khẩu. Sai bất kỳ cái nào -> null (không phân biệt để không lộ email đã đăng ký).
export const authenticate = async (email: string, password: string): Promise<User | null> => {
    const user = await User.findOne({ where: { email } });

    const hash = user?.password ?? DUMMY_HASH
    const isValid = await bcrypt.compare(password, hash)

    if (!user) return null;

    if (!user || !isValid) return null;

    return user;
};

// JWT lưu trong cookie "token"; middleware/authMiddleware.ts giải mã lại thành req.user.
export const createLoginToken = (user: User): string => {
    const payload: AuthUser = { userName: user.username, userId: user.id, email: user.email, role: user.role };
    return jwt.sign(
        payload,
        process.env.JWT_SECRET as string,
        { expiresIn: (process.env.JWT_EXPIRES_IN || '1h') as SignOptions['expiresIn'] }
    );
};
