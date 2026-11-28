import type { Application } from "express";
import express from "express";
import cors from "cors";

const app: Application = express();

//*MIDDLEWARE
app.use(cors());
app.use(express.json()); //* BODYPARSER

export default app;
