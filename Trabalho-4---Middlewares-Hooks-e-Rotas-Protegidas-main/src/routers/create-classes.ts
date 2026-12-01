import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { z } from "zod";
import { checkRequestJWT } from "./hooks/check-request-jwt.ts";
import { getAuthenticatedUserFromRequest } from "../utils/get-authenticated-user-from-request.ts";

export const createClassesRoute: FastifyPluginAsyncZod = async (app) => {
  app.post(
    "/classes",
    {
      preHandler: [checkRequestJWT],
      schema: {
        tags: ["classes"],
        summary: "Criar uma nova aula (rota protegida)",
        headers: z.object({
          authorization: z.string().optional(),
        }),
        body: z.object({
          subject: z.string().min(1),
          cost: z.number().positive(),
        }),
        response: {
          201: z.object({
            classId: z.string(),
            userId: z.string(),
            subject: z.string(),
            cost: z.number(),
          }),
          401: z.null(),
        },
      },
    },
    async (request, reply) => {
      const user = getAuthenticatedUserFromRequest(request);
      const { subject, cost } = request.body;

      return reply.status(201).send({
        classId: crypto.randomUUID(),
        userId: user.sub,
        subject,
        cost,
      });
    }
  );
};