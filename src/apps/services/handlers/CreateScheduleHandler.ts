import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { ErrorCodeEnum, StatusEnum, TServiceIdParam } from '../../../types/common.js';
import { AppError, handleRouteError } from '../../../utils/common.js';
import { serializeSchedule } from '../helpers/serviceSerializerHelper.js';
import { TCreateScheduleBody, TScheduleResponse } from '../service.types.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';
import { parseDateRange } from '../helpers/dataRangeParser.js';

export const createScheduleHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { serviceId } = request.params as TServiceIdParam;
        const { userId, priorityLevel, shiftStart: st, shiftEnd: ed } = request.body as TCreateScheduleBody;
        
        const authRepo = AuthRepoProvider.getAuthRepo();
        const service = await authRepo.getServiceById(serviceId);
        if(!service) {
            throw new AppError('Service not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }
        const { shiftStart, shiftEnd } = parseDateRange(st, ed);

        const member = await authRepo.getOrgMember(service.orgId, userId);
        if(!member || !member.user.isActive) {
            throw new AppError(
                'Schedule assignee must be an active member of this organisation',
                httpConstants.HTTP_STATUS_BAD_REQUEST,
                ErrorCodeEnum.BAD_REQUEST
            );
        }

        const schedule = await authRepo.createSchedule({
            serviceId,
            userId,
            priorityLevel,
            shiftStart,
            shiftEnd
        });

        const response: TScheduleResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                schedule: serializeSchedule(schedule)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_CREATED).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'createScheduleHandler');
    }
};