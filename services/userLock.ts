import type { Transaction } from 'sequelize';
import { User } from '../models/index.js';

// Khóa dòng user (SELECT ... FOR UPDATE) trong transaction để các thao tác giỏ/đơn
// của cùng một người chạy lần lượt, không chồng lên nhau.
export const lockUser = (userId: number, transaction: Transaction) =>
    User.findByPk(userId, { transaction, lock: transaction.LOCK.UPDATE });
