import { Router } from 'express';
import { aboutPage, homePage } from '../controllers/pages.controller.js';

const router = Router();

router.get('/', homePage);
router.get('/about', aboutPage);

export default router;
