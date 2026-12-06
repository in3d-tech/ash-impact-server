import express from "express";
import cors from "cors";
import { config } from "./config.js";
import routes from "./routes/index.js";

export const app = express();
app.use(cors({ origin: config.corsOrigin }));
app.use(express.json());
app.use(routes);
