
import 'dotenv/config';
import app from './app.js';
import connectDB from './config/db.js';

const startServer = async () => {
    await connectDB();

    const port = process.env.PORT || 3000;

    app.listen(port, () => {
        console.log(`Server running at http://localhost:${port}`);
    });
};

startServer().catch(err => {
    console.error('Failed to start server:', err);
    process.exit(1);
});
