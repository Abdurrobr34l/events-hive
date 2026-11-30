import { Router } from "express";
import { authController } from "./auth.controller";
import authMiddleware from "../../middleware/auth.middleware";
import authorizeRoles from "../../middleware/role.middleware";

const router = Router();

//* SIGNUP
router.post("/api/v1/auth/signup", authController.signup);

//* LOGIN
router.post("/api/v1/auth/login", authController.login);

export const authRoute = router;
