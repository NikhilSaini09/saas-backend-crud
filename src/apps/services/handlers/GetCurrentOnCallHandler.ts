import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { ErrorCodeEnum, StatusEnum, TServiceIdParam } from '../../../types/common.js';
import { AppError, handleRouteError } from '../../../utils/common.js';
import { serializeSchedule } from '../helpers/serviceSerializerHelper.js';
import { TCurrentOnCallResponse } from '../service.types.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';

export const getCurrentOnCallHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { serviceId } = request.params as TServiceIdParam;

        const authRepo = AuthRepoProvider.getAuthRepo();
        const service = await authRepo.getServiceById(serviceId);
        if(!service) {
            throw new AppError('Service not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }
        const schedules = await authRepo.getActiveOnCallSchedules(serviceId, new Date());

        const response: TCurrentOnCallResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                schedules: schedules.map(serializeSchedule)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'getCurrentOnCallHandler');
    }
};