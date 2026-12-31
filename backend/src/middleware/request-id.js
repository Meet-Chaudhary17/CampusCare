import { randomUUID } from 'node:crypto';
export function requestId(request,response,next) {
  request.id = randomUUID();
  response.setHeader('x-request-id',request.id);
  response.setHeader('Cache-Control','no-store');
  next();
}
