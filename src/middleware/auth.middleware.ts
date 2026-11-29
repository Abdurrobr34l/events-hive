import type { NextFunction, Request, Response } from "express";
import AppError from "../utils/app-error";
import jwt from "jsonwebtoken";
import config from "../config/env";
import type { JwtPayload } from "../modules/auth/auth.interface";

const authMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    throw new AppError("Authentication token is required.", 401);
  }

  const token = authHeader.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : authHeader.trim();
  if (!token) {
    throw new AppError("Authentication token is required.", 401);
  }

  let decoded;
  try {
    decoded = jwt.verify(token, config.secret_credential);
  } catch {
    throw new AppError("Invalid or expired token.", 401);
  }

  if (
    typeof decoded === "string" ||
    typeof decoded.id !== "number" ||
    (decoded.role !== "attendee" && decoded.role !== "organizer")
  ) {
    throw new AppError("Invalid token payload.", 401);
  }

  const userPayload: JwtPayload = {
    id: decoded.id,
    role: decoded.role,
  };

  req.user = userPayload;

  return next();
};

export default authMiddleware;