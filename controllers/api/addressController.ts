// API sổ địa chỉ của người đang đăng nhập (/api/me/addresses). Nghiệp vụ nằm ở services/addressService.ts.
import type { Request, Response } from 'express';
import * as addressService from '../../services/addressService.js';

// POST /api/me/addresses
// body: { name, phone, city, district, ward, street, is_default }
const addAddress = async (req: Request, res: Response) => {
    const { name, phone, city, district, ward, street, is_default } = req.body;

    if (!name || !phone || !city || !district || !ward || !street) {
        return res.status(400).json({ error: "Thiếu thông tin địa chỉ" });
    }

    try {
        const address = await addressService.addAddress(req.user!.userId, { name, phone, city, district, ward, street, is_default });
        return res.status(201).json(address);
    } catch (error) {
        console.error("Lỗi khi thêm địa chỉ:", error);
        return res.status(500).json({ error: "Lỗi hệ thống khi thêm địa chỉ" });
    }
};

// PATCH /api/me/addresses/:id      body: { is_default: true }
// Đặt làm mặc định thì bỏ cờ mặc định của các địa chỉ khác của cùng user.
const updateAddress = async (req: Request, res: Response) => {
    try {
        const address = await addressService.updateAddress(req.user!.userId, Number(req.params.id), req.body.is_default);
        if (!address) {
            return res.status(404).json({ error: "Không tìm ra địa chỉ" });
        }
        return res.status(200).json(address);
    } catch (error) {
        console.error("Lỗi khi thiết lập mặc định:", error);
        return res.status(500).json({ error: "Lỗi hệ thống khi thiết lập mặc định" });
    }
};

// DELETE /api/me/addresses/:id
const deleteAddress = async (req: Request, res: Response) => {
    try {
        const address = await addressService.deleteAddress(req.user!.userId, Number(req.params.id));
        if (!address) {
            return res.status(404).json({ error: "Không tìm ra địa chỉ" });
        }
        return res.status(200).json(address);
    } catch (error) {
        console.error("Lỗi khi xóa địa chỉ:", error);
        return res.status(500).json({ error: "Lỗi hệ thống khi xóa địa chỉ" });
    }
};

export { addAddress, updateAddress, deleteAddress };
