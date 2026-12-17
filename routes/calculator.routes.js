import { Router } from 'express';
import { calculatorPage } from '../controllers/calculator.controller.js';

const router = Router();

router.get('/calculator', calculatorPage);

export default router;
