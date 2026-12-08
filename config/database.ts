import 'dotenv/config'; // Đảm bảo dotenv đã được gọi
import { Sequelize } from 'sequelize';

const sequelize = new Sequelize(
    process.env.DB_NAME || 'phone_shop',
    process.env.DB_USER || 'postgres',
    process.env.DB_PASSWORD, // Lấy mật khẩu từ .env
    {
        host: process.env.DB_HOST || 'localhost',
        port: Number(process.env.DB_PORT) || 5432,
        dialect: 'postgres',
        logging: false,
    }
);

export default sequelize;
