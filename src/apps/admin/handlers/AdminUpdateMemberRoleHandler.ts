import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { adminService } from '../../../service/AdminService.js';
import { StatusEnum } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import {
    TAdminMemberResponse,
    TAdminUpdateMemberRoleBody,
    TOrgMemberParam
} from '../admin.types.js';
import { serializeAdminMember } from '../helpers/adminSerializerHelper.js';

export const adminUpdateMemberRoleHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { orgId, userId } = request.params as TOrgMemberParam;
        const { role } = request.body as TAdminUpdateMemberRoleBody;

        const member = await adminService.changeMemberRole(orgId, userId, role);
        const response: TAdminMemberResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                member: serializeAdminMember(member)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'adminUpdateMemberRoleHandler');
    }
};
