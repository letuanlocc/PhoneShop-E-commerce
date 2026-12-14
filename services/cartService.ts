// Nghiệp vụ giỏ hàng. Giỏ hàng = đơn 'pending' của người dùng (mỗi người tối đa 1).
// Các thao tác ghi trả về ServiceResult ({ status, error? | message... }).

import type { Transaction } from 'sequelize';
import { sequelize, Order, OrderItem, Product } from '../models/index.js';
import { lockUser } from './userLock.js';
import type { ServiceResult } from '../utils/serviceResult.js';
import IdempotencyKey from "../models/IdempotencyKey.js"
// Giỏ hàng kèm từng món và sản phẩm (cho trang giỏ hàng, trang thanh toán). Chưa có giỏ -> null.
export const getCartWithItems = (userId: number) =>
    Order.findOne({
        where: { user_id: userId, status: 'pending' },
        include: [{ model: OrderItem, include: [Product] }]
    });

// Các món trong giỏ (rỗng nếu chưa có giỏ).
export const getCartItems = async (userId: number) => {
    const cart = await getCartWithItems(userId);
    return cart ? cart.OrderItems ?? [] : [];
};

// ---------- Dữ liệu cho view giỏ hàng / thanh toán ----------

export type CartLine = {
    productId: number | null;
    product: Product | null;       // null nếu sản phẩm đã bị xóa
    quantity: number;
    unitPrice: number | null;      // null nếu không đọc được giá
    lineTotal: number;             // số lượng × đơn giá (0 nếu thiếu dữ liệu)
};

// Mỗi món trong giỏ thành một dòng đã tính sẵn tiền.
export const toCartLines = (items: OrderItem[]): CartLine[] =>
    items.map(item => {
        const quantity = Number(item.quantity);
        const price = Number(item.price_at_that_time);
        const valid = Number.isFinite(quantity) && Number.isFinite(price);
        return {
            productId: item.product_id,
            product: item.Product ?? null,
            quantity: Number.isFinite(quantity) ? quantity : 0,
            unitPrice: Number.isFinite(price) ? price : null,
            lineTotal: valid ? quantity * price : 0
        };
    });

// Tổng tiền tạm tính của các dòng.
export const totalOf = (lines: CartLine[]) =>
    lines.reduce((total, line) => total + line.lineTotal, 0);

// Giỏ hàng đã tính sẵn để render trang /cart và /checkout.
export const getCartView = async (userId: number) => {
    const cartLines = toCartLines(await getCartItems(userId));
    return { cartLines, cartTotal: totalOf(cartLines) };
};

// ---------- Dùng chung khi ghi ----------

const findCart = (userId: number, transaction: Transaction) =>
    Order.findOne({ where: { user_id: userId, status: 'pending' }, transaction });

// Tổng tiền = Σ số lượng × giá lúc thêm vào giỏ
const sumItems = (items: OrderItem[]) =>
    items.reduce((total, item) => total + item.quantity * Number(item.price_at_that_time), 0);

// ---------- Ghi ----------

// Thêm sản phẩm vào giỏ (đã có thì cộng dồn). Chưa có giỏ thì tạo mới.
export const addItem = (userId: number, productId: number, quantity: number, idempotencyKey: string) =>
    sequelize.transaction(async (transaction): Promise<ServiceResult> => {
        await lockUser(userId, transaction);

        const cart = await findCart(userId, transaction);
        const product = await Product.findByPk(productId, { transaction });
        if (!product) {
            return { status: 404, error: "Không tìm thấy sản phẩm" };
        }

        const existingItem = cart ? await OrderItem.findOne({
            where: { order_id: cart.id, product_id: productId },
            transaction
        }) : null;

        const newQuantity = Number(existingItem?.quantity || 0) + quantity;
        if (newQuantity > product.stock) {
            return { status: 400, error: "Số lượng sản phẩm đã chọn lớn hơn số lượng tồn kho" };
        }

        const activeCart = cart || await Order.create({
            user_id: userId,
            total_amount: 0,
            status: "pending"
        }, { transaction });

        if (existingItem) {
            await existingItem.update({ quantity: newQuantity }, { transaction });
        } else {
            await OrderItem.create({
                order_id: activeCart.id,
                product_id: productId,
                quantity: quantity,
                price_at_that_time: product.price
            }, { transaction });
        }

        const items = await OrderItem.findAll({ where: { order_id: activeCart.id }, transaction });
        await activeCart.update({ total_amount: sumItems(items) }, { transaction });

        const result ={ 
            status: cart ? 200 : 201,       // 201 khi vừa tạo giỏ mới
            message: "Đã thêm sản phẩm vào giỏ hàng",
            orderId: activeCart.id,
            quantity: newQuantity
        }
        await IdempotencyKey.update(
            { status: "done", response_status: result.status, response_body: result },
            { where: { key: idempotencyKey , user_id: userId }, transaction },
        )
        return result
    });

// Đặt lại số lượng một món. quantity = 0 nghĩa là xóa món đó.
// Giỏ không còn món nào thì xóa luôn giỏ.
export const setItemQuantity = (userId: number, productId: number, quantity: number) =>
    sequelize.transaction(async (transaction): Promise<ServiceResult> => {
        await lockUser(userId, transaction);

        const cart = await findCart(userId, transaction);
        if (!cart) {
            return { status: 404, error: "Không tìm thấy giỏ hàng" };
        }
        const item = await OrderItem.findOne({
            where: { order_id: cart.id, product_id: productId },
            transaction
        });
        if (!item) {
            return { status: 404, error: "Sản phẩm không có trong giỏ hàng" };
        }

        if (quantity > 0) {
            const product = await Product.findByPk(productId, { transaction });
            if (!product) {
                return { status: 404, error: "Không tìm thấy sản phẩm" };
            }
            if (product && quantity > product.stock) {
                return { status: 400, error: "Số lượng sản phẩm đã chọn lớn hơn số lượng tồn kho" };
            }
            await item.update({ quantity }, { transaction });
        } else {
            await item.destroy({ transaction });
        }

        const remainingItems = await OrderItem.findAll({ where: { order_id: cart.id }, transaction });
        if (remainingItems.length === 0) {
            await cart.destroy({ transaction });
            return { status: 200, message: "Đã xóa giỏ hàng", orderDeleted: true };
        }

        const totalAmount = sumItems(remainingItems);
        await cart.update({ total_amount: totalAmount }, { transaction });

        return { status: 200, message: "Đã cập nhật giỏ hàng", quantity, totalAmount };
    });
