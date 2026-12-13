import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { reportService } from '../../../service/ReportService.js';
import { StatusEnum } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import { TGenerateReportBody, TGenerateReportResponse } from '../report.types.js';

export const generateReportHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const body = request.body as TGenerateReportBody;
        const result = await reportService.enqueueReport(
            request.server.reportJobQueue,
            request.curUser!,
            body.orgId
        );

        const response: TGenerateReportResponse = {
            status: StatusEnum.SUCCESS,
            result
        };

        return reply.status(httpConstants.HTTP_STATUS_ACCEPTED).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'generateReportHandler');
    }
};
