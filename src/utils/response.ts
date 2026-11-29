import type { Response } from "express";

const successResponse = <T>(
  res: Response,
  statusCode: number,
  message: string,
  data: T,
) => {
  return res.status(statusCode).json({
    success: true,
    message: message,
    data: data,
  });
};

export default successResponse;
