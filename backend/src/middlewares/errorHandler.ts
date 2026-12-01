// Types
import type { Request, Response, NextFunction } from "express";

type HttpError = Error & {
  type?: string;
  status?: number;
  statusCode?: number;
};

const isHttpError = (error: unknown): error is HttpError => {
  return error instanceof Error;
};

export const errorHandler = (
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  console.error(error);

  if (isHttpError(error) && error.type === "entity.parse.failed") {
    res.status(400).json({
      message: "Malformed JSON in request body.",
    });
    return;
  }

  const providedStatus = isHttpError(error)
    ? (error.statusCode ?? error.status)
    : undefined;

  const statusCode =
    typeof providedStatus === "number" &&
    providedStatus >= 400 &&
    providedStatus <= 599
      ? providedStatus
      : 500;

  res.status(statusCode).json({
    message:
      statusCode === 500
        ? "Internal server error."
        : isHttpError(error)
          ? error.message
          : "Request failed.",
  });
};
