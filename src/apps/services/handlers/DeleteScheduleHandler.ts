import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { ErrorCodeEnum, StatusEnum, TSuccessMessageResult } from '../../../types/common.js';
import { AppError, handleRouteError } from '../../../utils/common.js';
import { TServiceScheduleParam } from '../service.types.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';
import { invalidateScheduleCache } from '../../../utils/cache.js';

export const deleteScheduleHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { serviceId, scheduleId } = request.params as TServiceScheduleParam;

        const authRepo = AuthRepoProvider.getAuthRepo();
        const existing = await authRepo.getScheduleById(scheduleId);
        if(!existing || existing.serviceId !== serviceId) {
            throw new AppError('On-call schedule not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        await authRepo.deleteSchedule(scheduleId);
        await invalidateScheduleCache(scheduleId);

        const response: TSuccessMessageResult = {
            status: StatusEnum.SUCCESS,
            result: {
                message: 'On-call schedule deleted successfully'
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'deleteScheduleHandler');
    }
};