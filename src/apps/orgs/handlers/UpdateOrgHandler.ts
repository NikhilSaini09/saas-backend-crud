import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { orgService } from '../../../service/OrgService.js';
import { StatusEnum, TOrgIdParam } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import { serializeOrg } from '../helpers/orgSerializerHelper.js';
import { TOrgResponse, TUpdateOrgBody } from '../org.types.js';

export const updateOrgHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { orgId } = request.params as TOrgIdParam;
        const body = request.body as TUpdateOrgBody;
        const org = await orgService.updateOrganisation(orgId, body);

        const response: TOrgResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                organisation: serializeOrg(org)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'updateOrgHandler');
    }
};
