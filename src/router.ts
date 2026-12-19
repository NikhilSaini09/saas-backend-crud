import { FastifyInstance, FastifyPluginAsync, FastifyError } from 'fastify';
import { constants as httpConstants } from 'http2';
import { healthRouter } from './healthRoutes.js';
import { StatusEnum, ErrorCodeEnum } from './types/common.js';
import { auditTrailMiddleware } from './middleware/auditTrailMiddleware.js';
import { adminActivityAlertMiddleware } from './middleware/adminActivityAlertMiddleware.js';
import { authRouter } from './apps/auth/router.js';
import { adminRouter } from './apps/admin/router.js';
import { orgRouter } from './apps/organisations/router.js';
import { serviceRouter } from './apps/services/router.js';
import { incidentRouter } from './apps/incidents/router.js';
import { runbookRouter } from './apps/runbooks/router.js';
import { reportRouter } from './apps/reports/router.js';
import { csvRouter } from './apps/csv/router.js';

const mainRouter: FastifyPluginAsync = async (server: FastifyInstance) => {
    server.addHook('onResponse', async (request, reply) => {
        try {
            await auditTrailMiddleware(request, reply);
            await adminActivityAlertMiddleware(request, reply);
        } catch(error) {
            request.log.error(error, 'Audit trail Middleware failed.');
        }
    });

    server.register(healthRouter, { prefix: '/' });
    server.register(adminRouter, { prefix: '/api/admin/v1/' });
    server.register(authRouter, { prefix: '/api/auth/v1/' });
    server.register(orgRouter, { prefix: '/api/orgs/v1/' });
    server.register(serviceRouter, { prefix: '/api/services/v1/' });
    server.register(incidentRouter, { prefix: '/api/incidents/v1/' });
    server.register(runbookRouter, { prefix: '/api/runbooks/v1/' });
    server.register(reportRouter, { prefix: '/api/reports/v1/' });
    server.register(csvRouter, { prefix: '/api/csv/v1/' });

    server.setErrorHandler((error: FastifyError, request, reply) => {
        const inputValidationError = error.code === 'FST_ERR_VALIDATION';
        const statusCode = error.statusCode;
        const isClientError = Boolean(statusCode && statusCode >= 400 && statusCode < 500);

        if(inputValidationError || isClientError) {
            request.log.warn({ error, reqId: request.id }, 'Request client/validation error');
        } else {
            request.log.error(error, 'Error occurred in fastify error handler');
        }

        const httpResponseCode: number = inputValidationError ? httpConstants.HTTP_STATUS_BAD_REQUEST
            : isClientError && statusCode ? statusCode : httpConstants.HTTP_STATUS_INTERNAL_SERVER_ERROR;

        const errorCode = inputValidationError ? ErrorCodeEnum.INPUT_VALIDATION_FAILED
            : httpResponseCode === httpConstants.HTTP_STATUS_NOT_FOUND ? ErrorCodeEnum.NOT_FOUND
                : httpResponseCode === httpConstants.HTTP_STATUS_UNAUTHORIZED ? ErrorCodeEnum.AUTHENTICATION_FAILED
                    : httpResponseCode === httpConstants.HTTP_STATUS_FORBIDDEN ? ErrorCodeEnum.ACCESS_DENIED
                        : httpResponseCode === httpConstants.HTTP_STATUS_TOO_MANY_REQUESTS ? ErrorCodeEnum.RATE_LIMIT_EXCEEDED
                            : isClientError ? ErrorCodeEnum.BAD_REQUEST : ErrorCodeEnum.INTERNAL_SERVER_ERROR;

        const errorResponse = {
            status: StatusEnum.FAILURE,
            error: {
                code: errorCode,
                message: inputValidationError || isClientError ? error.message || 'Bad request' : 'Unexpected internal server error'
            }
        };

        return reply.status(httpResponseCode).send(errorResponse);
    });
};

export default mainRouter;