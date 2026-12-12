import 'dotenv/config'; // Đảm bảo dotenv đã được gọi
import { Sequelize } from 'sequelize';

const isTest = process.env.NODE_ENV === 'test' || process.env.VITEST === 'true';
const testDatabase = process.env.TEST_DB_NAME;
const applicationDatabase = process.env.DB_NAME || 'phone_shop';

const databaseName = (() => {
    if (!isTest) return applicationDatabase;
    if (
        !testDatabase ||
        !/^[a-z][a-z0-9_]*_test$/.test(testDatabase) ||
        testDatabase === applicationDatabase
    ) {
        throw new Error('Tests require a separate TEST_DB_NAME ending in "_test".');
    }
    return testDatabase;
})();

const sequelize = new Sequelize(
    databaseName,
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
