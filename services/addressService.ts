// Sổ địa chỉ của khách. Mọi truy vấn đều kèm user_id để không đụng địa chỉ của người khác.

import { sequelize, Address } from '../models/index.js';

export type AddressInput = {
    name: string;
    phone: string;
    city: string;
    district: string;
    ward: string;
    street: string;
    is_default?: unknown;     // giá trị từ body, chỉ cần truthy/falsy
};

// Trang profile: địa chỉ mặc định trước, rồi mới nhất trước.
export const listAddresses = (userId: number) =>
    Address.findAll({
        where: { user_id: userId },
        order: [['is_default', 'DESC'], ['createdAt', 'DESC']]
    });

// Trang thanh toán: chỉ cần địa chỉ mặc định đứng đầu.
export const listAddressesForCheckout = (userId: number) =>
    Address.findAll({
        where: { user_id: userId },
        order: [['is_default', 'DESC']]
    });

// Địa chỉ được chọn sẵn ở trang thanh toán: địa chỉ mặc định, không có thì địa chỉ đầu tiên.
export const pickDefaultAddressId = (addresses: Address[]): number | null =>
    (addresses.find(address => address.is_default) || addresses[0])?.id ?? null;

// Thêm địa chỉ. Đặt làm mặc định thì bỏ cờ mặc định của các địa chỉ khác.
export const addAddress = (userId: number, input: AddressInput) =>
    sequelize.transaction(async (transaction) => {
        if (input.is_default) {
            await Address.update({ is_default: false }, { where: { user_id: userId }, transaction });
        }

        const { name, phone, city, district, ward, street } = input;
        return Address.create({
            user_id: userId,
            name, phone, city, district, ward, street,
            is_default: !!input.is_default
        }, { transaction });
    });

// Đặt một địa chỉ làm mặc định (isDefault truthy). Không tìm thấy -> null.
export const updateAddress = (userId: number, addressId: number, isDefault: unknown) =>
    sequelize.transaction(async (transaction) => {
        const address = await Address.findOne({ where: { id: addressId, user_id: userId }, transaction });
        if (!address) return null;

        if (isDefault) {
            await Address.update({ is_default: false }, { where: { user_id: userId }, transaction });
            await address.update({ is_default: !!isDefault }, { transaction });
        }
        return address;
    });

// Xóa địa chỉ. Nếu xóa địa chỉ mặc định thì địa chỉ mới nhất còn lại thành mặc định.
// Trả về địa chỉ vừa xóa; không tìm thấy -> null.
export const deleteAddress = (userId: number, addressId: number) =>
    sequelize.transaction(async (transaction) => {
        const address = await Address.findOne({ where: { id: addressId, user_id: userId }, transaction });
        if (!address) return null;

        const wasDefault = address.is_default;
        await address.destroy({ transaction });

        if (wasDefault) {
            const newest = await Address.findOne({
                where: { user_id: userId },
                order: [['createdAt', 'DESC']],
                transaction
            });
            if (newest) await newest.update({ is_default: true }, { transaction });
        }
        return address;
    });
