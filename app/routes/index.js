import { Router } from "express";
import videos from "./videos.routes.js";
import prompts from "./prompts.routes.js";
import library from "./library.routes.js";

const router = Router();

router.use(videos);
router.use(prompts);
router.use(library);

export default router;
