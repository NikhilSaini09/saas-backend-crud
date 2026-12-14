export const ALGORITHM = 'aes-256-gcm';
export const IV_LENGTH = 12;
export const SCRYPT_KEY_LENGTH = 64;
export const DEFAULT_TOKEN_MAX_AGE_MS = 15 * 60 * 1000;

export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
export const REFRESH_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;

export const SUPER_ADMIN_ID_CACHE_KEY = 'auth:super_admin_id';
export const USERS_LIST_CACHE_KEY = 'routes:auth:users_list';
export const AUTH_USER_CACHE_PREFIX = 'auth:user:';
export const AUTH_SUPER_ADMIN_CACHE_PREFIX = 'auth:is_super_admin:';
export const AUTH_REVOKED_SID_PREFIX = 'auth:revoked_sid:';
export const RBAC_ORG_MEMBER_PREFIX = 'rbac:org:';
export const RBAC_SERVICE_ORG_PREFIX = 'rbac:service_org:';
export const RBAC_INCIDENT_ORG_PREFIX = 'rbac:incident_org:';
export const RBAC_SCHEDULE_ORG_PREFIX = 'rbac:schedule_org:';
export const RBAC_RUNBOOK_ORG_PREFIX = 'rbac:runbook_org:';
export const REPORTS_SUMMARY_CACHE_PREFIX = 'reports:summary:';

export const ROLE_CACHE_TTL_SECONDS = 300;
export const USERS_LIST_CACHE_TTL_SECONDS = 60;
export const DEFAULT_PAGE_LIMIT = 20;
export const MAX_PAGE_LIMIT = 100;

export const AUDIT_LOG_BUFFER_KEY = 'buffer:audit_logs';
export const AUDIT_LOG_BATCH_SIZE = 100;
export const AUDIT_LOG_FLUSH_INTERVAL_MS = 5000;

export const SUPER_ADMIN_ALERT_BUFFER_KEY = 'buffer:super_admin_alerts';
export const SUPER_ADMIN_ALERT_BATCH_SIZE = 25;
export const SUPER_ADMIN_ALERT_FLUSH_INTERVAL_MS = 3000;

export const REPORT_CACHE_TTL_SECONDS = 120;

export const CACHE_KEY_PREFIX = 'cache:';
export const ATOMIC_LPOP_BATCH_SCRIPT = `
local items = redis.call('LRANGE', KEYS[1], 0, tonumber(ARGV[1]) - 1)
if #items > 0 then
    redis.call('LTRIM', KEYS[1], tonumber(ARGV[1]), -1)
end
return items
`;
