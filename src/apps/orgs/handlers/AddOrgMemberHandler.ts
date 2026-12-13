import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { orgService } from '../../../service/OrgService.js';
import { ErrorCodeEnum, StatusEnum, TOrgIdParam } from '../../../types/common.js';
import { AppError, handleRouteError } from '../../../utils/errorUtil.js';
import { serializeOrgMember } from '../helpers/orgSerializerHelper.js';
import { TAddOrgMemberBody, TOrgMemberResponse } from '../org.types.js';

export const addOrgMemberHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { orgId } = request.params as TOrgIdParam;
        const body = request.body as TAddOrgMemberBody;

        if(!body.userId && !body.email) {
            throw new AppError(
                'Either userId or email must be provided',
                httpConstants.HTTP_STATUS_BAD_REQUEST,
                ErrorCodeEnum.INPUT_VALIDATION_FAILED
            );
        }

        const member = await orgService.addMember(orgId, body);
        const response: TOrgMemberResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                member: serializeOrgMember(member)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_CREATED).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'addOrgMemberHandler');
    }
};
