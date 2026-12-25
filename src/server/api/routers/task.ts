import { TRPCError } from "@trpc/server";
import z from "zod";
import { createTRPCRouter, protectedProcedure } from "../trpc";
import type { db } from "~/server/db";

// Tasks have no owner column, so ownership always goes through the board.
// A column from another board, even one of the same user, is rejected too.
async function assertOwnColumn(
  database: typeof db,
  userId: string,
  columnId: string,
  boardId: string,
) {
  const column = await database.column.findFirst({
    where: { id: columnId, boardId, board: { userId } },
    select: { id: true },
  });
  if (!column) throw new TRPCError({ code: "NOT_FOUND" });
}

export const taskRouter = createTRPCRouter({
  getByBoard: protectedProcedure
  .input(z.object({ boardId: z.string() }))
  .query(async ({ ctx, input }) => {
    return ctx.db.task.findMany({
      where: { column: { board: { id: input.boardId, userId: ctx.session.user.id } } },
      orderBy: { order: "asc" }
    })
  }),

  create: protectedProcedure
  .input(z.object({
    name: z.string(),
    description: z.string().optional(),
    priority: z.enum(["low", "medium", "high"]),
    dueDate: z.date().optional(),
    columnId: z.string(), // ID de la columna, no el nombre
    boardId: z.string(),  // ID del board
  }))
  .mutation(async ({ ctx, input }) => {
    await assertOwnColumn(ctx.db, ctx.session.user.id, input.columnId, input.boardId);
    const lastTask = await ctx.db.task.findFirst({
      where: { columnId: input.columnId },
      orderBy: { order: "desc" }
    })
    return ctx.db.task.create({
      data: {
        name: input.name,
        description: input.description,
        priority: input.priority,
        dueDate: input.dueDate,
        order: (lastTask?.order ?? -1) + 1,
        boardId: input.boardId,
        columnId: input.columnId,
        createdBy: ctx.session.user.id,
      }
    })
  }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        name: z.string().optional(),
        description: z.string().optional(),
        priority: z.enum(["low", "medium", "high"]).optional(),
        dueDate: z.date().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.task.update({
        where: { id: input.id, column: { board: { userId: ctx.session.user.id } } },
        data: {
          name: input.name,
          description: input.description,
          priority: input.priority,
          dueDate: input.dueDate,
        },
      });
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.task.delete({
        where: { id: input.id, column: { board: { userId: ctx.session.user.id } } },
      });
    }),

    updateOrder: protectedProcedure
    .input(z.object({id: z.string(), order: z.number(), columnId: z.string()}))
    .mutation(async ({ctx, input}) => {
        const userId = ctx.session.user.id;
        const task = await ctx.db.task.findFirst({
            where: { id: input.id, column: { board: { userId } } },
            select: { boardId: true },
        });
        if (!task) throw new TRPCError({ code: "NOT_FOUND" });
        await assertOwnColumn(ctx.db, userId, input.columnId, task.boardId);
        return ctx.db.task.update({
            where: { id: input.id, column: { board: { userId } } },
            data: { order: input.order, columnId: input.columnId}
        })
    })
});
