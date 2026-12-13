import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { TOrgMemberParam } from '../../admin/admin.types.js';
import { orgService } from '../../../service/OrgService.js';
import { StatusEnum } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import { serializeOrgMember } from '../helpers/orgSerializerHelper.js';
import { TOrgMemberResponse, TUpdateOrgMemberBody } from '../org.types.js';

export const updateOrgMemberHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { orgId, userId } = request.params as TOrgMemberParam;
        const { role } = request.body as TUpdateOrgMemberBody;

        const member = await orgService.updateMemberRole(orgId, userId, role);
        const response: TOrgMemberResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                member: serializeOrgMember(member)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'updateOrgMemberHandler');
    }
};
