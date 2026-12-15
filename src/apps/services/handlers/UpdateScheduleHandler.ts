import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { ErrorCodeEnum, StatusEnum } from '../../../types/common.js';
import { AppError, handleRouteError } from '../../../utils/common.js';
import { serializeSchedule } from '../helpers/serviceSerializerHelper.js';
import {
    TScheduleResponse,
    TServiceScheduleParam,
    TUpdateScheduleBody
} from '../service.types.js';
import { AuthRepoProvider } from '../../../data/factories/AuthRepoProvider.js';
import { parseDateRange } from '../helpers/dataRangeParser.js';

export const updateScheduleHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { serviceId, scheduleId } = request.params as TServiceScheduleParam;
        const { userId, priorityLevel, shiftStart: st, shiftEnd: ed } = request.body as TUpdateScheduleBody;

        const authRepo = AuthRepoProvider.getAuthRepo();
        const service = await authRepo.getServiceById(serviceId);
        if(!service) {
            throw new AppError('Service not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }
        
        const existing = await authRepo.getScheduleById(scheduleId);
        if(!existing || existing.serviceId !== serviceId) {
            throw new AppError('On-call schedule not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        if(userId !== undefined) {
            const member = await authRepo.getOrgMember(service.orgId, userId);
            if(!member || !member.user.isActive) {
                throw new AppError(
                    'Schedule assignee must be an active member of this organisation',
                    httpConstants.HTTP_STATUS_BAD_REQUEST,
                    ErrorCodeEnum.BAD_REQUEST
                );
            }
        }

        const nextStart = st ?? existing.shiftStart.toISOString();
        const nextEnd = ed ?? existing.shiftEnd.toISOString();
        const { shiftStart, shiftEnd } = parseDateRange(nextStart, nextEnd);

        const updated = await authRepo.updateSchedule(scheduleId, {
            ...(userId !== undefined ? { userId } : {}),
            ...(priorityLevel !== undefined ? { priorityLevel } : {}),
            ...(shiftStart !== undefined ? { shiftStart } : {}),
            ...(shiftEnd !== undefined ? { shiftEnd } : {})
        });

        if(!updated) {
            throw new AppError('On-call schedule not found', httpConstants.HTTP_STATUS_NOT_FOUND, ErrorCodeEnum.NOT_FOUND);
        }

        const response: TScheduleResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                schedule: serializeSchedule(updated)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'updateScheduleHandler');
    }
};