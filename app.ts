
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cookieParser from 'cookie-parser';
import apiRoutes from './routes/api/index.js';
import webRoutes from './routes/web.js';
import { viewHelpers } from './utils/viewHelpers.js';
import { startIdempotencyCleanup } from './middleware/idempotencyMiddleware.js';
import createSession from './middleware/sessionMiddleware.js'
import { csrfProtection, csrfErrorHandler } from './middleware/csrfMiddleware.js'
import { createLimiter } from './middleware/rateLimiter.js'
import { getLimit } from './utils/rateLimiter.js';
import helmet from 'helmet';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
app.disable("x-powered-by"); 
//Use CSP (Content-Security-Policy)
app.use(
  helmet({
    xContentTypeOptions: true, //Avoiding MIME confusion (Tự suy đoán kiểu)
    contentSecurityPolicy: {
      reportOnly: false,
      directives: {
        upgradeInsecureRequests: null, //Up http to https
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", 'https://fonts.googleapis.com',],
        imgSrc: ["'self'", 'https://res.cloudinary.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        frameAncestors: ["'none'"],//avoiding clickjacking
        formAction: ["'self'"], 
      },
    },
  })
);

const apiLimiter = createLimiter(15, getLimit(300, 100000));
const pageLimiter = createLimiter(15, getLimit(300, 100000));

startIdempotencyCleanup()

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(cookieParser());

app.use(createSession)

app.use(csrfProtection) // tạo chuỗi và lưu vào session 

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

Object.assign(app.locals, viewHelpers);

app.get('/csrf-token', (req, res) => {
  res.json({ token: res.locals._csrf });
});

app.use('/api', apiLimiter, apiRoutes);
app.use('/', pageLimiter, webRoutes);

app.use(csrfErrorHandler);

export default app;
