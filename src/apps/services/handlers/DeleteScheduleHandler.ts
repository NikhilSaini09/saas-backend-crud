import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { serviceCatalogService } from '../../../service/ServiceCatalogService.js';
import { StatusEnum, TSuccessMessageResult } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import { TServiceScheduleParam } from '../service.types.js';

export const deleteScheduleHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { serviceId, scheduleId } = request.params as TServiceScheduleParam;
        await serviceCatalogService.deleteSchedule(serviceId, scheduleId);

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
