// Đăng nhập/đăng ký dùng form HTML thường (gửi form rồi chuyển trang),
// nên nằm ở phần trang chứ không ở /api. Nghiệp vụ nằm ở services/authService.ts.
import type { Request, Response } from 'express';
import * as authService from '../../services/authService.js';

// GET /register
const showRegister = (req: Request, res: Response) => {
    res.render("register", { error: null, username: "", email: "" });
};

// GET /login
const showLogin = (req: Request, res: Response) => {
    res.render("login", { error: null, email: "" });
};

// POST /register
const register = async (req: Request, res: Response) => {
    try {
        const { username, email, password } = req.body;
        
        const created = await authService.registerUser({ username, email, password });
        if (!created) {
            return res.status(409).render("register", { error: "Email này đã được đăng ký", username, email });
        }

        res.redirect("/login");
    } catch (err) {
        console.error("Lỗi đăng ký:", err);
        res.status(500).render("register", {
            error: "Lỗi hệ thống, vui lòng thử lại sau",
            username: req.body.username || "",
            email: req.body.email || ""
        });
    }
};

// POST /login
const login = async (req: Request, res: Response) => {
    try {
        const { email, password } = req.body;

        if(typeof email !== "string" || !email.trim() || typeof password !== "string" || !password){
            return res.status(400).render("login", {
                error: "Vui lòng nhập email và mật khẩu",
                email: typeof email === "string" ? email : ""
            });
        }
        const user = await authService.authenticate(email, password);

        if (!user) {
            // Dùng chung một thông báo để không lộ email nào đã đăng ký
            return res.status(401).render("login", { error: "Email hoặc mật khẩu không đúng", email });
        }

        
        res.cookie("token", authService.createLoginToken(user), {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
            maxAge: 60 * 60 * 1000
        });

        res.redirect(user.role === "admin" ? '/admin' : '/');
    } catch (err) {
        console.error("Lỗi đăng nhập:", err);
        res.status(500).render("login", {
            error: "Lỗi hệ thống, vui lòng thử lại sau",
            email: req.body.email || ""
        });
    }
};

// POST /logout
const logout = (req: Request, res: Response) => {
    res.clearCookie("token");
    res.redirect('/');
};

export { showRegister, showLogin, register, login, logout };
