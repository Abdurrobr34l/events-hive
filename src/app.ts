import type { Application } from "express";
import express from "express";
import cors from "cors";
import { authRoute } from "./modules/auth/auth.route";
import globalErrorHandler from "./middleware/error.middleware";

const app: Application = express();

//*MIDDLEWARE
app.use(cors());
app.use(express.json()); //* BODYPARSER

//* SIGNUP
app.use("/", authRoute)

//* LOGIN
app.use("/", authRoute)

//* GLOBAL ERROR HANDLER
app.use(globalErrorHandler)

export default app;
