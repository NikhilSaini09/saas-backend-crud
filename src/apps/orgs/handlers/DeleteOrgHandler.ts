import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { orgService } from '../../../service/OrgService.js';
import { StatusEnum, TOrgIdParam, TSuccessMessageResult } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';

export const deleteOrgHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { orgId } = request.params as TOrgIdParam;
        await orgService.deleteOrganisation(orgId);

        const response: TSuccessMessageResult = {
            status: StatusEnum.SUCCESS,
            result: {
                message: 'Organisation deleted successfully'
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'deleteOrgHandler');
    }
};
