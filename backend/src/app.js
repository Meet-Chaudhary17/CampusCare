import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { apiRouter } from './routes/index.js';
import { errorHandler } from './middleware/error-handler.js';
import { notFoundHandler } from './middleware/not-found-handler.js';
import { requestId } from './middleware/request-id.js';
import { apiRateLimiter } from './middleware/rate-limit.js';
import { AppError } from './utils/app-error.js';

export const app = express();
const client = new URL(env.CLIENT_URL);
const origins = new Set([client.origin]);
if (env.NODE_ENV === 'development' && process.env.RENDER !== 'true') {
  for (const port of [5173,5190,3000]) {
    origins.add('http://localhost:'+port);
    origins.add('http://127.0.0.1:'+port);
  }
}
app.set('trust proxy',process.env.RENDER === 'true' ? 1 : false);
app.disable('x-powered-by');
app.use(requestId);
app.use(helmet());
app.use(cors({
  origin(origin,callback) {
    if (!origin || origins.has(origin)) return callback(null,true);
    callback(new AppError(403,'ORIGIN_DENIED','Origin not allowed.'));
  },
  credentials:false,methods:['GET','POST','PUT','PATCH','DELETE'],
  allowedHeaders:['Content-Type','Authorization'],maxAge:600
}));
if (env.NODE_ENV !== 'test') app.use(morgan(':method :status :response-time ms :res[x-request-id]'));
app.get('/health',(_req,res)=>res.json({status:'ok',timestamp:new Date().toISOString()}));
app.use('/api',apiRateLimiter);
app.use(express.json({limit:'32kb',inflate:false}));
app.use('/api/v1',apiRouter);
app.use(notFoundHandler);
app.use(errorHandler);
export default app;
