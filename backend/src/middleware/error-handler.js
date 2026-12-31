import { AppError } from '../utils/app-error.js';
import { logger } from '../utils/logger.js';

export function errorHandler(error,request,response,_next) {
  let failure = error instanceof AppError ? error : null;
  if (error.code === 'P2002') failure = new AppError(409,'DUPLICATE','This entry already exists.');
  if (['P2003','P2025'].includes(error.code)) failure = new AppError(409,'INVALID_REFERENCE','The selected record is unavailable.');
  if (error.type === 'entity.too.large') failure = new AppError(413,'REQUEST_TOO_LARGE','Request too large.');
  if (error.type === 'entity.parse.failed') failure = new AppError(400,'INVALID_JSON','Invalid JSON.');
  if (error.type === 'encoding.unsupported' || error.type === 'charset.unsupported') failure = new AppError(415,'UNSUPPORTED_ENCODING','Unsupported encoding.');
  if (error instanceof URIError && error.status === 400) failure = new AppError(400,'INVALID_PATH','Invalid URL.');
  if (!failure) {
    logger.error({requestId:request.id},'Unhandled request error');
    failure = new AppError(500,'INTERNAL_SERVER_ERROR','An unexpected error occurred.');
  }
  response.status(failure.statusCode).json({success:false,error:{code:failure.code,message:failure.message},requestId:request.id});
}
