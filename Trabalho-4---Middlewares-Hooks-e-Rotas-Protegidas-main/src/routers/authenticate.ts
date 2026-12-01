import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { eq } from "drizzle-orm";
import { verify } from "argon2";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { db } from "../database/client.ts";
import { users } from "../database/schema.ts";
import { env } from "../utils/env.ts";


export const authenticateRoute: FastifyPluginAsyncZod = async (app) => {
  app.post(
    "/sessions",
    {
      schema: {
        tags: ["auth"],
        summary: "Autenticar usuário",
        headers: z.object({
          "x-platform": z.enum(["web", "mobile"]).optional(),
        }),
        body: z.object({
          email: z.string().email(),
          password: z.string().min(6),
        }),
        response: {
          200: z.object({
            token: z.string().optional(),
          }),
          401: z.null(),
        },
      },
    },
    async (request, reply) => {
      const { email, password } = request.body;
      const platform = request.headers["x-platform"];

      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.email, email));

      if (!user) {
        return reply.status(401).send();
      }

      const isPasswordValid = await verify(user.password, password);

      if (!isPasswordValid) {
        return reply.status(401).send();
      }

      const token = jwt.sign(
        { sub: user.id, role: user.role },
        env.JWT_TOKEN,
        { expiresIn: "7d" }
      );

      if (platform === "web") {
        return reply
          .setCookie("token", token, {
            path: "/",
            httpOnly: true,
            sameSite: "lax",
            secure: env.NODE_ENV === "production",
          })
          .status(200)
          .send({});
      }

      return reply.status(200).send({ token });
    }
  );
};