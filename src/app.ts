import type { Application } from "express";
import express from "express";
import cors from "cors";
import { authRoute } from "./modules/auth/auth.route";

const app: Application = express();

//*MIDDLEWARE
app.use(cors());
app.use(express.json()); //* BODYPARSER

//* SIGNUP
app.use("/", authRoute)

export default app;
