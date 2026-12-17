import 'dotenv/config';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { faker } from '@faker-js/faker';

import { Runbooks } from '../models/runbook.js';
import { AuditLogs } from '../models/audit_logs.js';
import { SuperAdminAlerts } from '../models/super_admin_alert.js';
import { IncidentTimelines, type ITimelineEntry } from '../models/incident_timelines.js';
import { hashPassword, hashToken } from '../../plugin/crypto.js';

import {
    IncidentEventTypeEnum,
    RunbookStepTypeEnum,
    SeverityEnum,
    SuperAdminAlertTypeEnum,
    SystemRoleEnum
} from '../../types/common.js';
import { TOrgMember } from '../data.types.js';

import {
    PrismaClient,
    ServiceTier,
    OrgRole,
    SystemRole,
    Severity,
    IncidentStatus
} from '../models/prisma/generated/prisma-client-auth/index.js';
import { PrismaPg } from '@prisma/adapter-pg';

const adapter = new PrismaPg({
    connectionString: process.env.POSTGRES_DB_URL!,
});

const prismaClient = new PrismaClient({ adapter });

const CONFIG = {
    EXTRA_USERS: 14,
    ORGS: 5,
    SERVICES_PER_ORG: 4,
    INCIDENTS_PER_SERVICE: 5,
    AUDIT_LOGS: 30
};

type TAlertScenarioKey = 'db-timeout' | 'oom-kill' | '5xx-spike' | 'jwt-error' | 'queue-lag';

type TAlertScenario = {
    fingerprintSuffix: TAlertScenarioKey;
    source: 'DATADOG' | 'SENTRY' | 'PROMETHEUS';
    severity: Severity;
    title: string;
    rawPayload: Record<string, unknown>;
};

const buildScenarioForService = (
    scenarioKey: TAlertScenarioKey,
    serviceName: string,
    serviceSlug: string
): TAlertScenario => {
    switch(scenarioKey) {
        case 'db-timeout': {
            const activeConnections = faker.number.int({ min: 88, max: 99 });
            return {
                fingerprintSuffix: 'db-timeout',
                source: 'DATADOG',
                severity: Severity.SEV1,
                title: `[DATADOG] ${serviceName}: PostgreSQL connection pool saturated (${activeConnections}%)`,
                rawPayload: {
                    monitorId: faker.number.int({ min: 100000, max: 999999 }),
                    metric: 'postgres.connections.active_pct',
                    value: activeConnections,
                    threshold: 85,
                    tags: ['env:production', `service:${serviceSlug}`, 'region:ap-south-1']
                }
            };
        }
        case 'oom-kill':
            return {
                fingerprintSuffix: 'oom-kill',
                source: 'PROMETHEUS',
                severity: Severity.SEV1,
                title: `[PROMETHEUS] ${serviceName}: Container OOMKilled (Exit 137)`,
                rawPayload: {
                    alertname: 'KubeContainerOOMKilled',
                    pod: `${serviceSlug}-7f9b8c-xk29p`,
                    namespace: 'production',
                    memoryLimitMi: 512,
                    restartCount: faker.number.int({ min: 2, max: 6 })
                }
            };
        case '5xx-spike': {
            const errorRate = faker.number.float({ min: 6.2, max: 18.5, fractionDigits: 1 });
            return {
                fingerprintSuffix: '5xx-spike',
                source: 'DATADOG',
                severity: Severity.SEV2,
                title: `[DATADOG] ${serviceName}: HTTP 5xx error rate spiked to ${errorRate}%`,
                rawPayload: {
                    monitorId: faker.number.int({ min: 100000, max: 999999 }),
                    metric: 'http.server.5xx_rate',
                    value: errorRate,
                    threshold: 5,
                    tags: ['env:production', `service:${serviceSlug}`]
                }
            };
        }
        case 'jwt-error':
            return {
                fingerprintSuffix: 'jwt-error',
                source: 'SENTRY',
                severity: Severity.SEV3,
                title: `[SENTRY] ${serviceName}: JsonWebTokenError spike on token verification`,
                rawPayload: {
                    exception: 'JsonWebTokenError',
                    message: 'invalid signature during bearer token decode',
                    eventCount: faker.number.int({ min: 40, max: 250 }),
                    stacktrace: [
                        'authenticateUserMiddleware (authenticateUserMiddleware.ts:26)',
                        'verifyToken (crypto.ts:80)'
                    ],
                    release: `v${faker.system.semver()}`
                }
            };
        case 'queue-lag':
        default: {
            const queuedJobs = faker.number.int({ min: 1200, max: 4500 });
            return {
                fingerprintSuffix: 'queue-lag',
                source: 'PROMETHEUS',
                severity: Severity.SEV4,
                title: `[PROMETHEUS] ${serviceName}: BullMQ backlog reached ${queuedJobs} waiting jobs`,
                rawPayload: {
                    alertname: 'BullMQQueueBacklogHigh',
                    queue: 'REPORT',
                    waitingJobs: queuedJobs,
                    threshold: 500,
                    environment: 'production'
                }
            };
        }
    }
};

const SCENARIO_KEYS: TAlertScenarioKey[] = [
    'db-timeout',
    'oom-kill',
    '5xx-spike',
    'jwt-error',
    'queue-lag'
];

const INCIDENT_STATUS_ROTATION: IncidentStatus[] = [
    IncidentStatus.TRIGGERED,
    IncidentStatus.ACKNOWLEDGED,
    IncidentStatus.ESCALATED,
    IncidentStatus.MITIGATED,
    IncidentStatus.RESOLVED
];

const RESPO_SERVICES = [
    { name: 'auth-api', tier: ServiceTier.CRITICAL, slaResponseMins: 10 },
    { name: 'alert-ingestor', tier: ServiceTier.CRITICAL, slaResponseMins: 10 },
    { name: 'notification-worker', tier: ServiceTier.STANDARD, slaResponseMins: 15 },
    { name: 'incident-gateway', tier: ServiceTier.STANDARD, slaResponseMins: 30 }
];

async function main() {
    const startTime = Date.now();

    if(!process.env.MONGODB_URL || !process.env.MONGODB_NAME) {
        throw new Error('MONGODB_URL or MONGODB_NAME is missing');
    }
    await mongoose.connect(process.env.MONGODB_URL, {
        dbName: process.env.MONGODB_NAME
    });
    await prismaClient.$connect();

    console.log('Cleaning existing data...');
    await prismaClient.incident.deleteMany();
    await prismaClient.onCallSchedule.deleteMany();
    await prismaClient.orgMember.deleteMany();
    await prismaClient.refreshToken.deleteMany();
    await prismaClient.service.deleteMany();
    await prismaClient.organisation.deleteMany();
    await prismaClient.user.deleteMany();

    await Promise.all([
        SuperAdminAlerts.deleteMany({}),
        Runbooks.deleteMany({}),
        AuditLogs.deleteMany({}),
        IncidentTimelines.deleteMany({})
    ]);

    const [superAdminHash, sharedDevPasswordHash, ...extraUserHashes] = await Promise.all([
        hashPassword('SuperSecret123!'),
        hashPassword('Password123!'),
        ...Array.from({ length: CONFIG.EXTRA_USERS }, (_, index) => hashPassword(`Password12${index}!`))
    ]);

    const superAdminId = crypto.randomUUID();
    const aliceId = crypto.randomUUID();
    const bobId = crypto.randomUUID();
    const charlieId = crypto.randomUUID();
    const danaId = crypto.randomUUID();
    const disabledId = crypto.randomUUID();

    const users = [
        {
            id: superAdminId,
            name: 'Platform Super Admin',
            email: 'superadmin@platform.dev',
            passwordHash: superAdminHash,
            systemRole: SystemRole.SUPER_ADMIN,
            isActive: true
        },
        {
            id: aliceId,
            name: 'Alice Sharma',
            email: 'alice@respo.dev',
            passwordHash: sharedDevPasswordHash,
            systemRole: SystemRole.USER,
            isActive: true
        },
        {
            id: bobId,
            name: 'Bob Verma',
            email: 'bob@respo.dev',
            passwordHash: sharedDevPasswordHash,
            systemRole: SystemRole.USER,
            isActive: true
        },
        {
            id: charlieId,
            name: 'Charlie Nair',
            email: 'charlie@respo.dev',
            passwordHash: sharedDevPasswordHash,
            systemRole: SystemRole.USER,
            isActive: true
        },
        {
            id: danaId,
            name: 'Dana Kapoor',
            email: 'dana@respo.dev',
            passwordHash: sharedDevPasswordHash,
            systemRole: SystemRole.USER,
            isActive: true
        },
        {
            id: disabledId,
            name: 'Disabled Responder',
            email: 'disabled@respo.dev',
            passwordHash: sharedDevPasswordHash,
            systemRole: SystemRole.USER,
            isActive: false
        },
        ...Array.from({ length: CONFIG.EXTRA_USERS }, (_, index) => ({
            id: crypto.randomUUID(),
            name: faker.person.fullName(),
            email: `user${index + 1}@example.test`,
            passwordHash: extraUserHashes[index],
            systemRole: SystemRole.USER,
            isActive: index < CONFIG.EXTRA_USERS - 2
        }))
    ];

    const activeRegularUsers = users.filter(
        (user) => user.systemRole === SystemRole.USER && user.isActive
    );
    const activeNonRespoCoreUsers = activeRegularUsers.filter(
        (user) => ![aliceId, bobId, charlieId, danaId].includes(user.id)
    );

    const refreshTokens = [
        {
            userId: aliceId,
            tokenHash: hashToken(`seed_refresh_${aliceId}`),
            expiresAt: faker.date.soon({ days: 7 })
        },
        {
            userId: bobId,
            tokenHash: hashToken(`seed_refresh_${bobId}`),
            expiresAt: faker.date.soon({ days: 7 })
        },
        {
            userId: disabledId,
            tokenHash: hashToken(`seed_revoked_${disabledId}`),
            expiresAt: faker.date.soon({ days: 7 }),
            revokedAt: new Date(Date.now() - 24 * 60 * 60 * 1000)
        }
    ];

    const organisationData = Array.from({ length: CONFIG.ORGS }, (_, index) => {
        if(index === 0) {
            return {
                name: 'Respo',
                slug: 'respo',
                monthlyAlertQuota: 5000,
                isSuspended: false
            };
        }

        const name = faker.company.name();
        const slug = `${faker.helpers.slugify(name).toLowerCase()}-${faker.string.alphanumeric(4).toLowerCase()}`;
        return {
            name,
            slug,
            monthlyAlertQuota: faker.helpers.arrayElement([1000, 5000, 10000]),
            isSuspended: index === CONFIG.ORGS - 1
        };
    });

    await prismaClient.user.createMany({ data: users });
    await prismaClient.refreshToken.createMany({ data: refreshTokens });
    await prismaClient.organisation.createMany({ data: organisationData });

    const organisations = await prismaClient.organisation.findMany({
        where: {
            slug: { in: organisationData.map((org) => org.slug) }
        }
    });
    const organisationBySlug = new Map(organisations.map((org) => [org.slug, org]));

    const userById = new Map(users.map((user) => [user.id, user]));
    const orgOnCallCandidatesById = new Map<number, typeof activeRegularUsers>();
    const orgMembers: TOrgMember[] = [];

    for(const [index, orgData] of organisationData.entries()) {
        const org = organisationBySlug.get(orgData.slug);
        if(!org) {
            throw new Error(`Organisation not found: ${orgData.slug}`);
        }

        if(index === 0) {
            const extraPool = faker.helpers.arrayElements(activeNonRespoCoreUsers, 3);
            const members = [
                { orgId: org.id, userId: aliceId, role: OrgRole.OWNER },
                { orgId: org.id, userId: bobId, role: OrgRole.ADMIN },
                { orgId: org.id, userId: charlieId, role: OrgRole.RESPONDER },
                { orgId: org.id, userId: danaId, role: OrgRole.VIEWER },
                { orgId: org.id, userId: disabledId, role: OrgRole.RESPONDER },
                ...extraPool.map((extra) => ({
                    orgId: org.id,
                    userId: extra.id,
                    role: OrgRole.RESPONDER
                }))
            ];
            orgMembers.push(...members);

            orgOnCallCandidatesById.set(
                org.id,
                members
                    .filter((member) => member.role !== OrgRole.VIEWER)
                    .map((member) => userById.get(member.userId)!)
                    .filter((member) => member.isActive)
            );
        } else {
            const selected = faker.helpers.arrayElements(activeNonRespoCoreUsers, 5);
            const members = selected.map((user, memberIndex) => ({
                orgId: org.id,
                userId: user.id,
                role: memberIndex === 0 ? OrgRole.OWNER : memberIndex === 1
                    ? OrgRole.ADMIN : memberIndex === selected.length - 1
                        ? OrgRole.VIEWER : OrgRole.RESPONDER
            }));
            orgMembers.push(...members);

            orgOnCallCandidatesById.set(
                org.id,
                members
                    .filter((member) => member.role !== OrgRole.VIEWER)
                    .map((member) => userById.get(member.userId)!)
                    .filter((member) => member.isActive)
            );
        }
    }

    const serviceData = [];
    for(const org of organisations) {
        for(let index = 0; index < CONFIG.SERVICES_PER_ORG; index++) {
            if(org.slug === 'respo') {
                const preset = RESPO_SERVICES[index];
                serviceData.push({
                    orgId: org.id,
                    name: preset.name,
                    slug: `respo-${preset.name}`,
                    tier: preset.tier,
                    slaResponseMins: preset.slaResponseMins
                });
            } else {
                const serviceName = `${faker.hacker.noun()}-${faker.helpers.arrayElement([
                    'api',
                    'worker',
                    'gateway',
                    'sync'
                ])}`;
                const serviceSlug = `${org.slug}-${serviceName.toLowerCase().replace(/[^a-z0-9-]/g, '')}-${index}`;
                serviceData.push({
                    orgId: org.id,
                    name: serviceName,
                    slug: serviceSlug,
                    tier: faker.helpers.arrayElement([
                        ServiceTier.CRITICAL,
                        ServiceTier.STANDARD,
                        ServiceTier.INTERNAL
                    ]),
                    slaResponseMins: faker.helpers.arrayElement([10, 15, 30])
                });
            }
        }
    }

    await prismaClient.orgMember.createMany({ data: orgMembers });
    await prismaClient.service.createMany({ data: serviceData });

    const services = await prismaClient.service.findMany({
        where: {
            slug: { in: serviceData.map((service) => service.slug) }
        }
    });

    const schedules = [];
    const serviceResponders = new Map<
        number,
        { primary: (typeof users)[number]; secondary: (typeof users)[number] }
    >();

    const now = Date.now();
    const sevenDaysAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);
    const fourHoursAgo = new Date(now - 4 * 60 * 60 * 1000);
    const inTwentyHours = new Date(now + 20 * 60 * 60 * 1000);

    for(const service of services) {
        const candidates = orgOnCallCandidatesById.get(service.orgId);
        if(!candidates || candidates.length < 2) {
            throw new Error(`Not enough active on-call candidates for organisation ${service.orgId}`);
        }

        const [primaryUser, secondaryUser] =
            service.slug.startsWith('respo-')
                ? [userById.get(charlieId)!, userById.get(bobId)!]
                : faker.helpers.arrayElements(candidates, 2);

        serviceResponders.set(service.id, { primary: primaryUser, secondary: secondaryUser });

        schedules.push(
            {
                serviceId: service.id,
                userId: secondaryUser.id,
                priorityLevel: 1,
                shiftStart: sevenDaysAgo,
                shiftEnd: fourHoursAgo
            },
            {
                serviceId: service.id,
                userId: primaryUser.id,
                priorityLevel: 1,
                shiftStart: fourHoursAgo,
                shiftEnd: inTwentyHours
            },
            {
                serviceId: service.id,
                userId: secondaryUser.id,
                priorityLevel: 2,
                shiftStart: fourHoursAgo,
                shiftEnd: inTwentyHours
            }
        );
    }

    await prismaClient.onCallSchedule.createMany({ data: schedules });

    const runbooks = [];
    const incidentData = [];
    const pendingTimelines: { orgId: number; entries: ITimelineEntry[] }[] = [];

    for(const [serviceIndex, service] of services.entries()) {
        const org = organisations.find((item) => item.id === service.orgId);
        const responders = serviceResponders.get(service.id);
        if(!org || !responders) {
            throw new Error(`Missing org or on-call responders for service ${service.id}`);
        }

        const { primary, secondary } = responders;
        const playbookName = `${service.name} Recovery Playbook`;

        runbooks.push({
            orgId: org.id,
            serviceId: service.id,
            name: playbookName,
            triggerSeverities: [SeverityEnum.SEV1, SeverityEnum.SEV2],
            steps: [
                {
                    order: 1,
                    title: 'Verify Health Endpoint',
                    stepType: RunbookStepTypeEnum.HTTP_CHECK,
                    config: {
                        url: `https://${org.slug}.internal/${service.slug}/health`,
                        expectedStatus: 200
                    }
                },
                {
                    order: 2,
                    title: 'Approve Container Restart',
                    stepType: RunbookStepTypeEnum.MANUAL_APPROVAL,
                    config: {
                        message: `Health check failed for ${service.slug}. Approve restarting container?`,
                        requiredRole: OrgRole.ADMIN,
                        timeoutMinutes: 15
                    }
                },
                {
                    order: 3,
                    title: 'Restart Unhealthy Container',
                    stepType: RunbookStepTypeEnum.SHELL_COMMAND,
                    config: {
                        host: `${service.slug}-prod-01`,
                        command: `kubectl rollout restart deploy/${service.slug}`
                    }
                }
            ]
        });

        for(let index = 0; index < CONFIG.INCIDENTS_PER_SERVICE; index++) {
            const scenarioKey = SCENARIO_KEYS[index % SCENARIO_KEYS.length];
            const scenario = buildScenarioForService(scenarioKey, service.name, service.slug);
            const fingerprint = `${service.slug}:${scenario.fingerprintSuffix}`;
            const status = INCIDENT_STATUS_ROTATION[(serviceIndex + index) % INCIDENT_STATUS_ROTATION.length];

            const triggeredOffsetMs = faker.number.int({
                min: 3 * 60 * 60 * 1000,
                max: 6 * 24 * 60 * 60 * 1000
            });
            const triggeredAt = new Date(now - triggeredOffsetMs);

            const isEscalated = status === IncidentStatus.ESCALATED;
            const isTriggered = status === IncidentStatus.TRIGGERED;
            const hasBeenAcknowledged = !isTriggered && !isEscalated;

            const acknowledgedAt = hasBeenAcknowledged
                ? new Date(triggeredAt.getTime() + faker.number.int({ min: 2, max: service.slaResponseMins }) * 60 * 1000)
                : null;

            const resolvedAt =
                status === IncidentStatus.RESOLVED && acknowledgedAt
                    ? new Date(acknowledgedAt.getTime() + faker.number.int({ min: 15, max: 75 }) * 60 * 1000)
                    : null;

            const assignee = isEscalated ? secondary : primary;

            incidentData.push({
                orgId: org.id,
                serviceId: service.id,
                assigneeId: assignee.id,
                fingerprint,
                title: scenario.title,
                severity: scenario.severity,
                status,
                triggeredAt,
                acknowledgedAt,
                resolvedAt
            });

            const entries: ITimelineEntry[] = [
                {
                    type: IncidentEventTypeEnum.TRIGGERED,
                    actorUserId: null,
                    message: `Incident triggered via ${scenario.source}. Paged ${primary.name} (priority 1).`,
                    metadata: {
                        source: scenario.source,
                        fingerprint,
                        rawPayload: scenario.rawPayload
                    },
                    createdAt: triggeredAt,
                    updatedAt: triggeredAt
                }
            ];

            if(isTriggered) {
                const dedupAt = new Date(triggeredAt.getTime() + 90 * 1000);
                entries.push({
                    type: IncidentEventTypeEnum.DEDUPLICATED,
                    actorUserId: null,
                    message: 'Duplicate alert payload collapsed into active incident.',
                    metadata: { fingerprint, duplicateCount: faker.number.int({ min: 2, max: 7 }) },
                    createdAt: dedupAt,
                    updatedAt: dedupAt
                });
            }

            if(isEscalated) {
                const escalatedAt = new Date(triggeredAt.getTime() + service.slaResponseMins * 60 * 1000);
                entries.push({
                    type: IncidentEventTypeEnum.ESCALATED,
                    actorUserId: null,
                    message: `No acknowledgement within ${service.slaResponseMins}m SLA. Escalated to ${secondary.name} (priority 2).`,
                    metadata: { fromUserId: primary.id, toUserId: secondary.id, slaResponseMins: service.slaResponseMins },
                    createdAt: escalatedAt,
                    updatedAt: escalatedAt
                });
            }

            if(acknowledgedAt) {
                entries.push({
                    type: IncidentEventTypeEnum.ACKNOWLEDGED,
                    actorUserId: primary.id,
                    message: `Acknowledged by ${primary.name}.`,
                    metadata: null,
                    createdAt: acknowledgedAt,
                    updatedAt: acknowledgedAt
                });
            }

            if(status === IncidentStatus.ACKNOWLEDGED) {
                const commentAt = new Date(acknowledgedAt!.getTime() + 4 * 60 * 1000);
                entries.push({
                    type: IncidentEventTypeEnum.COMMENT,
                    actorUserId: primary.id,
                    message: `Investigating ${scenario.fingerprintSuffix} metrics on ${service.slug}.`,
                    metadata: null,
                    createdAt: commentAt,
                    updatedAt: commentAt
                });
            }

            const runbookRan =
                (status === IncidentStatus.MITIGATED || status === IncidentStatus.RESOLVED) &&
                (scenario.severity === Severity.SEV1 || scenario.severity === Severity.SEV2);

            if(runbookRan && acknowledgedAt) {
                const runbookAt = new Date(acknowledgedAt.getTime() + 5 * 60 * 1000);
                entries.push({
                    type: IncidentEventTypeEnum.RUNBOOK_EXECUTED,
                    actorUserId: primary.id,
                    message: `Executed "${playbookName}" (3/3 steps succeeded).`,
                    metadata: { serviceId: service.id, stepsExecuted: 3 },
                    createdAt: runbookAt,
                    updatedAt: runbookAt
                });
            }

            if(status === IncidentStatus.MITIGATED || status === IncidentStatus.RESOLVED) {
                const mitigatedAt = new Date(acknowledgedAt!.getTime() + faker.number.int({ min: 8, max: 14 }) * 60 * 1000);
                entries.push({
                    type: IncidentEventTypeEnum.MITIGATED,
                    actorUserId: primary.id,
                    message: `Service ${service.slug} stabilized after mitigation.`,
                    metadata: null,
                    createdAt: mitigatedAt,
                    updatedAt: mitigatedAt
                });
            }

            if(resolvedAt) {
                entries.push({
                    type: IncidentEventTypeEnum.RESOLVED,
                    actorUserId: primary.id,
                    message: `Incident resolved by ${primary.name}.`,
                    metadata: null,
                    createdAt: resolvedAt,
                    updatedAt: resolvedAt
                });
            }

            pendingTimelines.push({
                orgId: org.id,
                entries
            });
        }
    }

    const createdIncidents = await prismaClient.incident.createManyAndReturn({
        data: incidentData,
        select: {
            id: true,
            orgId: true,
            status: true
        }
    });

    if(createdIncidents.length !== pendingTimelines.length) {
        throw new Error('Mismatch between created incidents and pending timelines.');
    }

    const timelines = pendingTimelines.map((timeline, index) => ({
        incidentId: createdIncidents[index].id,
        orgId: timeline.orgId,
        entries: timeline.entries
    }));

    const respoOrg = organisations.find((org) => org.slug === 'respo');
    const suspendedOrg = organisations.find((org) => org.isSuspended);
    if(!respoOrg) {
        throw new Error('Respo organisation not found');
    }

    const respoService = services.find((service) => service.orgId === respoOrg.id);
    if(!respoService) {
        throw new Error('Respo service not found');
    }

    const resolvedRespoIncident = createdIncidents.find(
        (incident) => incident.orgId === respoOrg.id && incident.status === IncidentStatus.RESOLVED
    );

    const auditTemplates = [
        {
            method: 'PATCH',
            path: '/api/admin/v1/orgs/:orgId/quota',
            url: `/api/admin/v1/orgs/${respoOrg.id}/quota`,
            orgId: respoOrg.id,
            statusCode: 200,
            actor: { id: superAdminId, name: 'Platform Super Admin', email: 'superadmin@platform.dev', role: SystemRoleEnum.SUPER_ADMIN },
            body: { monthlyAlertQuota: respoOrg.monthlyAlertQuota }
        },
        {
            method: 'PATCH',
            path: '/api/services/v1/:serviceId',
            url: `/api/services/v1/${respoService.id}`,
            orgId: respoOrg.id,
            statusCode: 200,
            actor: { id: aliceId, name: 'Alice Sharma', email: 'alice@respo.dev', role: SystemRoleEnum.USER },
            body: { slaResponseMins: respoService.slaResponseMins }
        },
        {
            method: 'POST',
            path: '/api/incidents/v1/:incidentId/acknowledge',
            url: `/api/incidents/v1/${createdIncidents[0].id}/acknowledge`,
            orgId: respoOrg.id,
            statusCode: 200,
            actor: { id: charlieId, name: 'Charlie Nair', email: 'charlie@respo.dev', role: SystemRoleEnum.USER },
            body: {}
        },
        {
            method: 'POST',
            path: '/api/auth/v1/login',
            url: '/api/auth/v1/login',
            orgId: null,
            statusCode: 200,
            actor: { id: bobId, name: 'Bob Verma', email: 'bob@respo.dev', role: SystemRoleEnum.USER },
            body: { email: 'bob@respo.dev', password: '**********' }
        },
        {
            method: 'DELETE',
            path: '/api/services/v1/:serviceId',
            url: `/api/services/v1/${respoService.id}`,
            orgId: respoOrg.id,
            statusCode: 403,
            actor: { id: danaId, name: 'Dana Kapoor', email: 'dana@respo.dev', role: SystemRoleEnum.USER },
            body: {}
        }
    ];

    const auditLogs = Array.from({ length: CONFIG.AUDIT_LOGS }, (_, index) => {
        const template = auditTemplates[index % auditTemplates.length];
        const timestamp = faker.date.recent({ days: 7 });

        return {
            ipAddress: faker.internet.ipv4(),
            userAgent: 'VSCode-REST-Client',
            host: 'localhost:4000',
            userId: template.actor.id,
            method: template.method,
            path: template.path,
            url: template.url,
            orgId: template.orgId,
            contentType: 'application/json',
            updateObject: template.body,
            responseStatusCode: template.statusCode,
            requestTimeStamp: timestamp,
            responseTimeMS: faker.number.int({ min: 5, max: 95 }),
            userName: template.actor.name,
            userEmail: template.actor.email,
            userSystemRole: template.actor.role,
            createdAt: timestamp
        };
    });

    const superAdminAlerts = [
        {
            eventType: SuperAdminAlertTypeEnum.ORG_QUOTA_CHANGED,
            severity: SeverityEnum.SEV3,
            actorUserEmail: 'superadmin@platform.dev',
            actorSystemRole: SystemRoleEnum.SUPER_ADMIN,
            orgId: respoOrg.id,
            targetResource: { type: 'ORGANIZATION', id: String(respoOrg.id) },
            summary: `Updated monthly quota for ${respoOrg.name} to ${respoOrg.monthlyAlertQuota}`,
            diff: { before: { monthlyAlertQuota: 1000 }, after: { monthlyAlertQuota: respoOrg.monthlyAlertQuota } },
            ip: '127.0.0.1',
            isRead: true,
            createdAt: faker.date.recent({ days: 6 })
        },
        {
            eventType: SuperAdminAlertTypeEnum.USER_DEACTIVATED,
            severity: SeverityEnum.SEV2,
            actorUserEmail: 'superadmin@platform.dev',
            actorSystemRole: SystemRoleEnum.SUPER_ADMIN,
            orgId: respoOrg.id,
            targetResource: { type: 'USER', id: disabledId },
            summary: 'Deactivated user disabled@respo.dev',
            diff: { before: { isActive: true }, after: { isActive: false } },
            ip: '127.0.0.1',
            isRead: false,
            createdAt: faker.date.recent({ days: 5 })
        },
        {
            eventType: SuperAdminAlertTypeEnum.ROLE_ESCALATED,
            severity: SeverityEnum.SEV2,
            actorUserEmail: 'alice@respo.dev',
            actorSystemRole: SystemRoleEnum.USER,
            orgId: respoOrg.id,
            targetResource: { type: 'ORG_MEMBER', id: bobId },
            summary: 'Promoted bob@respo.dev to ADMIN in Respo',
            diff: { before: { role: OrgRole.RESPONDER }, after: { role: OrgRole.ADMIN } },
            ip: '127.0.0.1',
            isRead: false,
            createdAt: faker.date.recent({ days: 4 })
        },
        ...(suspendedOrg
            ? [
                  {
                      eventType: SuperAdminAlertTypeEnum.ORG_SUSPENDED,
                      severity: SeverityEnum.SEV1,
                      actorUserEmail: 'superadmin@platform.dev',
                      actorSystemRole: SystemRoleEnum.SUPER_ADMIN,
                      orgId: suspendedOrg.id,
                      targetResource: { type: 'ORGANIZATION', id: String(suspendedOrg.id) },
                      summary: `Suspended organisation ${suspendedOrg.name}`,
                      diff: { before: { isSuspended: false }, after: { isSuspended: true } },
                      ip: '127.0.0.1',
                      isRead: false,
                      createdAt: faker.date.recent({ days: 3 })
                  }
              ]
            : []),
        {
            eventType: SuperAdminAlertTypeEnum.SERVICE_DELETED,
            severity: SeverityEnum.SEV2,
            actorUserEmail: 'alice@respo.dev',
            actorSystemRole: SystemRoleEnum.USER,
            orgId: respoOrg.id,
            targetResource: { type: 'SERVICE', id: 'svc-legacy-cron-09' },
            summary: 'Deleted deprecated service respo-legacy-cron',
            diff: { before: { slug: 'respo-legacy-cron' }, after: null },
            ip: '127.0.0.1',
            isRead: true,
            createdAt: faker.date.recent({ days: 2 })
        },
        ...(resolvedRespoIncident
            ? [
                  {
                      eventType: SuperAdminAlertTypeEnum.INCIDENT_FORCE_CLOSED,
                      severity: SeverityEnum.SEV2,
                      actorUserEmail: 'superadmin@platform.dev',
                      actorSystemRole: SystemRoleEnum.SUPER_ADMIN,
                      orgId: respoOrg.id,
                      targetResource: { type: 'INCIDENT', id: String(resolvedRespoIncident.id) },
                      summary: `Force-closed incident #${resolvedRespoIncident.id}`,
                      diff: { before: { status: IncidentStatus.MITIGATED }, after: { status: IncidentStatus.RESOLVED } },
                      ip: '127.0.0.1',
                      isRead: false,
                      createdAt: faker.date.recent({ days: 1 })
                  }
              ]
            : [])
    ];

    await Promise.all([
        Runbooks.insertMany(runbooks),
        IncidentTimelines.insertMany(timelines),
        AuditLogs.insertMany(auditLogs),
        SuperAdminAlerts.insertMany(superAdminAlerts)
    ]);

    console.log(`Bulk seed finished in ${Date.now() - startTime}ms:`);
    console.log(`- PostgreSQL: ${users.length} users, ${organisations.length} organisations, ${services.length} services, ${createdIncidents.length} incidents.`);
    console.log(`- MongoDB: ${timelines.length} timelines, ${runbooks.length} runbooks, ${auditLogs.length} audit logs, ${superAdminAlerts.length} super admin alerts.`);
}

main()
    .catch((error) => {
        console.error('Fake Data Failed:', error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prismaClient.$disconnect();
        await mongoose.disconnect();
    });