import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { ErrorCodeEnum, StatusEnum } from '../../../types/common.js';
import { AppError, handleRouteError, isValidObjectId } from '../../../utils/common.js';
import {
    TAlertActionResponse,
    TAlertIdParam,
    TMarkAlertReadBody
} from '../admin.types.js';
import { serializeSuperAdminAlert } from '../helpers/adminSerializerHelper.js';
import { MongoDbRepoProvider } from '../../../data/factories/MongoDbRepoProvider.js';
import { invalidateReportSummaryCaches } from '../../../utils/cache.js';

export const markAlertReadHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { alertId } = request.params as TAlertIdParam;
        const body = (request.body || {}) as TMarkAlertReadBody;
        const isRead = typeof body.isRead === 'boolean' ? body.isRead : true;

        if(!isValidObjectId(alertId)) {
            throw new AppError('Invalid alertId format', httpConstants.HTTP_STATUS_BAD_REQUEST, ErrorCodeEnum.INPUT_VALIDATION_FAILED);
        }

        const mongoRepo = MongoDbRepoProvider.getMongoDbRepo();
        const alert = await mongoRepo.markSuperAdminAlertRead(alertId, isRead);
        if(!alert) {
            throw new AppError('Super admin alert not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        await invalidateReportSummaryCaches(alert.orgId);

        const response: TAlertActionResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                alert: serializeSuperAdminAlert(alert)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'markAlertReadHandler');
    }
};