import type { Request, Response, NextFunction } from "express";
import AppError from "../utils/app-error";

const authorizeRoles = (...allowedRoles: ("attendee" | "organizer")[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new AppError("Authentication required.", 401);
    }

    if (!allowedRoles.includes(req.user.role)) {
      throw new AppError(
        "You do not have permission to perform this action.",
        403,
      );
    }

    next();
  };
};

export default authorizeRoles;
