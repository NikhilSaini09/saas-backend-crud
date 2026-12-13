import { Type, type Static } from 'typebox';

export const HealthResponseSchema = Type.Object({
    status: Type.Literal('ok'),
    timestamp: Type.String(),
    uptime: Type.Number()
});
export type THealthResponse = Static<typeof HealthResponseSchema>;

export const EchoBodySchema = Type.Object({
    message: Type.String({ minLength: 1 }),
    count: Type.Optional(Type.Integer({ minimum: 1 }))
});
export type TEchoBody = Static<typeof EchoBodySchema>;

export const EchoReturnSchema = Type.Object({
    received: Type.String({ minLength: 1 }),
    count: Type.Integer({ minimum: 1 })
});
export type TEchoReturn = Static<typeof EchoReturnSchema>;