import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as httpConstants } from 'http2';
import { reportService } from '../../../service/ReportService.js';
import { StatusEnum } from '../../../types/common.js';
import { handleRouteError } from '../../../utils/errorUtil.js';
import { TReportSummaryQuery, TReportSummaryResponse } from '../report.types.js';

export const getReportSummaryHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
        const query = request.query as TReportSummaryQuery;
        const result = await reportService.getReportSummary(
            request.curUser!,
            query.orgId,
            query.refresh
        );

        const response: TReportSummaryResponse = {
            status: StatusEnum.SUCCESS,
            result
        };

        return reply.status(httpConstants.HTTP_STATUS_OK).send(response);
    } catch(error) {
        return handleRouteError(error, request, reply, 'getReportSummaryHandler');
    }
};
