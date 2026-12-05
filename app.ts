
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cookieParser from 'cookie-parser';

import apiRoutes from './routes/api/index.js';
import webRoutes from './routes/web.js';
import { viewHelpers } from './utils/viewHelpers.js';
import {startIdempotencyCleanup} from './middleware/idempotencyMiddleware.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
startIdempotencyCleanup()
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.use(cookieParser());

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

Object.assign(app.locals, viewHelpers);

app.use('/api', apiRoutes);
app.use('/', webRoutes);

export default app;
