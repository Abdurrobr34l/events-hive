import type { Application } from "express";
import express from "express";
import cors from "cors";
import { authRoute } from "./modules/auth/auth.route";
import globalErrorHandler from "./middleware/error.middleware";
import { eventsRoute } from "./modules/event/event.route";

const app: Application = express();

//*MIDDLEWARE
app.use(cors());
app.use(express.json()); //* BODYPARSER

//* SIGNUP & LOGIN
app.use("/", authRoute)

//* EVENTS
app.use("/", eventsRoute);

//* GLOBAL ERROR HANDLER
app.use(globalErrorHandler)

export default app;
