import express from 'express';
import { getAllGigs, createGig, getGigById, updateGig, deleteGig } from '../controllers/gigController.js';
import { validateCreateGig, validateUpdateGig, validateGigId } from '../validators/gigValidator.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();
router.get('/', getAllGigs);
router.get('/:id', validateGigId, getGigById);
router.post('/', authenticate, validateCreateGig, createGig);
router.patch('/:id', authenticate, validateGigId, validateUpdateGig, updateGig);
router.delete('/:id', authenticate, validateGigId, deleteGig);
export default router;
