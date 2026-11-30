import type { Request, Response } from "express";
import { authService } from "./auth.service";
import successResponse from "../../utils/response";

//* USER SIGNUP
const signup = async (req: Request, res: Response) => {
  // try {
  //   const result = await authService.signupUserInDB(req.body);
  //   return successResponse(res, 201, "User registered successfully", result);
  // } catch (error) {
  //   let statusCode = 500;
  //   let message = "Internal server error";

  //   if (error instanceof Error) {
  //     if (error.message.startsWith("Validation:")) {
  //       statusCode = 400;
  //       message = error.message;
  //     } else if (error.message === "Email already registered") {
  //       statusCode = 409;
  //       message = error.message;
  //     } else if (error.message.startsWith("Invalid role")) {
  //       statusCode = 400;
  //       message = error.message;
  //     }
  //   }

  //   res.status(statusCode).json({
  //     success: false,
  //     message,
  //   });
  // }

  const result = await authService.signupUserInDB(req.body);
  return successResponse(res, 201, "User registered successfully", result);
};

//* USER LOGIN
const login = async (req: Request, res: Response) => {
  const result = await authService.loginUser(req.body);

  return successResponse(res, 200, "User LoggedIn successfully", result)
};

export const authController = {
  signup,
  login,
};
