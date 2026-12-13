import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { TOrgMemberParam } from '../../admin/admin.types.js';
import { orgService } from '../../../service/OrgService.js';
import { StatusEnum, TSuccessMessageResult } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';

export const removeOrgMemberHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { orgId, userId } = request.params as TOrgMemberParam;
        await orgService.removeMember(orgId, userId);

        const response: TSuccessMessageResult = {
            status: StatusEnum.SUCCESS,
            result: {
                message: 'Member removed from organisation'
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'removeOrgMemberHandler');
    }
};
