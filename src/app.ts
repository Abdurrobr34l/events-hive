import type { Application } from "express";
import express from "express";
import cors from "cors";
import { authRoute } from "./modules/auth/auth.route";
import { eventsRoute } from "./modules/event/event.route";
import { bookingRoute } from "./modules/booking/booking.route";
import globalErrorHandler from "./middleware/error.middleware";
import successResponse from "./utils/response";

const app: Application = express();

//*MIDDLEWARE
app.use(cors());
app.use(express.json()); //* BODYPARSER

app.get("/", (req, res) => {
  successResponse(res, 200, "EventHive API is running!", null)
})

//* SIGNUP & LOGIN
app.use("/", authRoute);

//* EVENTS
app.use("/", eventsRoute);

//* BOOKING
app.use("/", bookingRoute);

//* GLOBAL ERROR HANDLER
app.use(globalErrorHandler);

export default app;
