import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { serviceCatalogService } from '../../../service/ServiceCatalogService.js';
import { StatusEnum } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import { serializeSchedule } from '../helpers/serviceSerializerHelper.js';
import {
    TScheduleResponse,
    TServiceScheduleParam,
    TUpdateScheduleBody
} from '../service.types.js';

export const updateScheduleHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { serviceId, scheduleId } = request.params as TServiceScheduleParam;
        const body = request.body as TUpdateScheduleBody;
        const schedule = await serviceCatalogService.updateSchedule(serviceId, scheduleId, body);

        const response: TScheduleResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                schedule: serializeSchedule(schedule)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'updateScheduleHandler');
    }
};
