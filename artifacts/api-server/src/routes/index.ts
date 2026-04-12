import { Router, type IRouter } from "express";
import healthRouter from "./health";
import botRouter from "./bot";
import blacklistRouter from "./blacklist";
import ticketsRouter from "./tickets";
import backupsRouter from "./backups";
import settingsRouter from "./settings";

const router: IRouter = Router();

router.use(healthRouter);
router.use(botRouter);
router.use(blacklistRouter);
router.use(ticketsRouter);
router.use(backupsRouter);
router.use(settingsRouter);

export default router;
