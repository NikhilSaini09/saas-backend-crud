import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { reportService } from '../../../service/ReportService.js';
import { StatusEnum, TOrgIdQuery } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import { TReportJobParam, TReportJobStatusResponse } from '../report.types.js';

export const getReportJobStatusHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const { jobId } = request.params as TReportJobParam;
        const { orgId } = request.query as TOrgIdQuery;

        const result = await reportService.getReportJobStatus(
            request.server.reportJobQueue,
            jobId,
            request.curUser!,
            orgId
        );

        const response: TReportJobStatusResponse = {
            status: StatusEnum.SUCCESS,
            result
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'getReportJobStatusHandler');
    }
};
