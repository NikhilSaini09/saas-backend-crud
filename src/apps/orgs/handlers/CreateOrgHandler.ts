import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { orgService } from '../../../service/OrgService.js';
import { StatusEnum } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import { serializeOrg } from '../helpers/orgSerializerHelper.js';
import { TCreateOrgBody, TOrgResponse } from '../org.types.js';

export const createOrgHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const body = request.body as TCreateOrgBody;
        const org = await orgService.createOrganisation(request.curUser!.id, body);

        const response: TOrgResponse = {
            status: StatusEnum.SUCCESS,
            result: {
                organisation: serializeOrg(org)
            }
        };

        return reply.status(httpConstants.HTTP_STATUS_CREATED).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'createOrgHandler');
    }
};
