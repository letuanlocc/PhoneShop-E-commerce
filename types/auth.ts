// Dữ liệu được ký trong JWT (xem authController.login) và gắn vào req.user.
export interface AuthUser {
    userName: string;
    userId: number;
    email: string;
    role: string;
}
