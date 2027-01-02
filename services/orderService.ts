// Nghiệp vụ đơn hàng: liệt kê, đếm, đặt hàng, hủy, xác nhận đã nhận, admin đổi trạng thái.
// Các thao tác ghi trả về ServiceResult ({ status, error? | message... }) để controller gửi nguyên cho client.

import { Op, type Includeable, type Transaction, type WhereOptions } from 'sequelize';
import { sequelize, Address, Order, OrderItem, Product, User } from '../models/index.js';
import { lockUser } from './userLock.js';
import { ORDER_STATUS_FLOW } from '../constants/orderStatus.js';
import { countPages, pageOffset } from '../utils/pagination.js';
import type { ServiceResult } from '../utils/serviceResult.js';
import IdempotencyKey from "../models/IdempotencyKey.js"
import { CheckoutError } from '../utils/errors.js';

// ---------- Đọc ----------

type ListOrdersOptions = {
    status: string;                  // một giá trị trong ORDER_FILTERS ('all' = mọi đơn trừ giỏ hàng)
    page: number;
    pageSize: number;
    paginatedStatuses: string[];     // chỉ các bộ lọc này mới chia trang; còn lại lấy hết
    userId?: number;                 // có -> chỉ đơn của người này
    include: Includeable[];
};

// Danh sách đơn theo bộ lọc trạng thái, mới nhất trước.
const listOrders = async (options: ListOrdersOptions) => {
    const { status, page, pageSize, paginatedStatuses, userId, include } = options;
    const paginated = paginatedStatuses.includes(status);

    const where: WhereOptions<Order> = {
        ...(userId !== undefined && { user_id: userId }),
        status: status === 'all' ? { [Op.ne]: 'pending' } : status   // 'pending' là giỏ hàng, không phải đơn
    };

    const { count, rows: orders } = await Order.findAndCountAll({
        where,
        include,
        distinct: true,
        order: [['createdAt', 'DESC'], ['id', 'DESC']],    // thêm id để thứ tự cố định khi trùng thời gian
        ...(paginated && {
            limit: pageSize,
            offset: pageOffset(page, pageSize)
        })
    });

    return { orders, totalPages: paginated ? countPages(count, pageSize) : 1 };
};

// Đơn của một khách (trang profile): 3 đơn/trang, kèm sản phẩm trong đơn.
export const listCustomerOrders = (userId: number, status: string, page: number) =>
    listOrders({
        userId, status, page,
        pageSize: 3,
        paginatedStatuses: ['all', 'cancelled', 'delivered'],
        include: [{ model: OrderItem, include: [Product] }]
    });

// Đơn của mọi khách (trang admin): 6 đơn/trang, kèm tên khách.
export const listAllOrders = (status: string, page: number) =>
    listOrders({
        status, page,
        pageSize: 6,
        paginatedStatuses: ['all', 'cancelled', 'delivered'],
        include: [{ model: User, attributes: ['id', 'username'] }]
    });

// Số đơn theo từng trạng thái (không tính giỏ hàng) + tổng 'all'.
// Có userId -> chỉ đếm đơn của người đó.
export const countOrdersByStatus = async (userId?: number) => {
    const rows = await Order.count({
        where: {
            ...(userId !== undefined && { user_id: userId }),
            status: { [Op.ne]: 'pending' }
        },
        group: ['status']
    });

    const counts: Record<string, number> = { processing: 0, shipping: 0, delivered: 0, cancelled: 0 };
    rows.forEach(row => { counts[String(row.status)] = row.count; });
    counts.all = rows.reduce((sum, row) => sum + row.count, 0);
    return counts;
};

// ---------- Dùng chung khi ghi ----------

// Hủy đơn: trả lại tồn kho cho từng sản phẩm trong đơn (sản phẩm đã bị xóa thì bỏ qua).
const restoreStock = async (orderId: number, transaction: Transaction) => {
    const items = await OrderItem.findAll({
        where: { order_id: orderId },
        order: [['product_id', 'ASC']],         
        transaction
    });

    for (const item of items) {
        if (item.product_id == null) continue;
        const product = await Product.findByPk(item.product_id, { transaction, lock: transaction.LOCK.UPDATE });
        if (!product) continue;

        await product.update({ stock: product.stock + item.quantity }, { transaction });
    }
};

// ---------- Ghi (phía khách) ----------

export type PlaceOrderInput = {
    name?: string;
    phone?: string;
    address?: string;
    address_id?: number | string;    // có thì lấy người nhận từ sổ địa chỉ, bỏ qua name/phone/address
};

// Đặt hàng: chốt giỏ hàng ('pending') thành đơn 'processing', trừ tồn kho, chốt giá hiện tại.
export const placeOrder = async (userId: number,idempotencyKey: string,input: PlaceOrderInput): Promise<ServiceResult> => {
    try {
        return await sequelize.transaction(async (transaction) => {
            let { name, phone, address } = input;

            await lockUser(userId, transaction);

            const order = await Order.findOne({
                where: { user_id: userId, status: 'pending' },
                transaction,
                lock: transaction.LOCK.UPDATE
            });
            if (!order) {
                throw new CheckoutError(404, "Không tìm thấy giỏ hàng");
            }
            if (input.address_id) {
                const saved = await Address.findOne({
                    where: { id: input.address_id, user_id: userId },
                    transaction
                });
                if (!saved) {
                    throw new CheckoutError(400, "Địa chỉ không hợp lệ");
                }
                name = saved.name;
                phone = saved.phone;
                address = saved.address;
            }
            if (!name || !phone || !address) {
                throw new CheckoutError(400, "Thiếu thông tin người nhận");
            }
            const orderItems = await OrderItem.findAll({
                where: { order_id: order.id },
                order: [['product_id', 'ASC']],
                transaction
            });

            if (orderItems.length === 0) {
                throw new CheckoutError(400, "Giỏ hàng trống");
            }

            let totalAmount = 0;
            for (const item of orderItems) {
                const product = item.product_id == null
                    ? null
                    : await Product.findByPk(item.product_id, {
                        transaction,
                        lock: transaction.LOCK.UPDATE
                    });
                if (!product) {
                    throw new CheckoutError(400, "Có sản phẩm không còn bán");
                }
                if (item.quantity > product.stock) {
                    throw new CheckoutError(400,`${product.name} không đủ tồn kho`);
                }
                await product.update({
                    stock: product.stock - item.quantity
                }, { transaction });

                await item.update({
                    price_at_that_time: product.price
                }, { transaction });

                totalAmount += item.quantity * Number(product.price);
            }

            await order.update({
                total_amount: totalAmount,
                status: 'processing',
                shipping_address: address,
                phone,
                receiver_name: name
            }, { transaction });

            const result = {
                status: 201,
                message: "Đặt hàng thành công",
                orderId: order.id
            };

            const [updatedCount]  = await IdempotencyKey.update(
                {
                    status: "done",
                    response_status: result.status,
                    response_body: result
                },
                {
                    where: { key: idempotencyKey, user_id: userId },
                    transaction
                }
            );
            
            if (updatedCount !== 1) {
                throw new Error("Failed to complete idempotency record");
            }
            return result;
        });
    } catch (error) {
        if (error instanceof CheckoutError) {
            return {
                status: error.status,
                error: error.message
            };
        }
        throw error;
    }
};

// Khách hủy đơn: chỉ đơn 'processing' của chính khách; trả lại tồn kho.
export const cancelOrderByCustomer = (userId: number, orderId: number) =>
    sequelize.transaction(async (transaction): Promise<ServiceResult> => {
        await lockUser(userId, transaction);

        const order = await Order.findOne({
            where: { user_id: userId, id: orderId, status: "processing" },
            transaction,
            lock: transaction.LOCK.UPDATE
        });
        if (!order) return { status: 404, error: "Không tìm thấy đơn có thể hủy" };

        await restoreStock(order.id, transaction);
        await order.update({ status: "cancelled" }, { transaction });
        return { status: 200, message: "Đã hủy đơn hàng" };
    });

// Khách xác nhận đã nhận hàng: chỉ đơn 'shipping' của chính khách -> 'delivered'.
export const confirmDelivered = (userId: number, orderId: number) =>
    sequelize.transaction(async (transaction): Promise<ServiceResult> => {
        await lockUser(userId, transaction);

        const order = await Order.findOne({
            where: { user_id: userId, id: orderId, status: "shipping" },
            transaction,
            lock: transaction.LOCK.UPDATE
        });
        if (!order) return { status: 404, error: "Không tìm thấy đơn đang giao" };

        await order.update({ status: 'delivered' }, { transaction });
        return { status: 200, message: "Đã xác nhận nhận hàng" };
    });

// ---------- Ghi (phía admin) ----------

// Admin đổi trạng thái theo ORDER_STATUS_FLOW. Hủy thì trả lại tồn kho.
// (Controller đã chặn trước: status chỉ là 'shipping' hoặc 'cancelled'.)
export const updateStatusByAdmin = (orderId: number, status: 'shipping' | 'cancelled') =>
    sequelize.transaction(async (transaction): Promise<ServiceResult> => {
        const order = await Order.findOne({
            where: { id: orderId },
            transaction,
            lock: transaction.LOCK.UPDATE
        });
        if (!order) return { status: 404, error: "Không tìm thấy đơn" };

        if (!ORDER_STATUS_FLOW[order.status]?.includes(status)) {
            return { status: 400, error: "Không thể chuyển trạng thái này" };
        }

        if (status === "cancelled") {
            await restoreStock(order.id, transaction);
        }
        await order.update({ status }, { transaction });

        return {
            status: 200,
            message: status === 'cancelled' ? "Đã hủy đơn hàng" : "Đã xác nhận, đơn đang giao"
        };
    });
