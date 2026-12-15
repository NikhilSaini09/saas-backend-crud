import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { ErrorCodeEnum, StatusEnum, TServiceIdParam, TSuccessMessageResult } from '../../../types/common.js';
import { AppError, handleRouteError } from '../../../utils/common.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';
import { invalidateReportSummaryCaches, invalidateServiceCache } from '../../../utils/cache.js';

export const deleteServiceHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { serviceId } = request.params as TServiceIdParam;

        const authRepo = AuthRepoProvider.getAuthRepo();
        const existing = await authRepo.getServiceById(serviceId);
        if(!existing) {
            throw new AppError('Service not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        const deleted = await authRepo.deleteService(serviceId);
        if(!deleted) {
            throw new AppError('Service not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        await Promise.all([
            invalidateServiceCache(serviceId),
            invalidateReportSummaryCaches(existing.orgId)
        ]);

        const response: TSuccessMessageResult = {
            status: StatusEnum.SUCCESS,
            result: {
                message: 'Service deleted successfully'
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'deleteServiceHandler');
    }
};