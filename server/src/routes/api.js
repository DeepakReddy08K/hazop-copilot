import { Router } from 'express';
import {
  getConfig,
  listStudies,
  getStudyById,
  createStudy,
  deleteStudy,
} from '../controllers/studyController.js';
import {
  getNodeById,
  createNode,
  updateNode,
  deleteNode,
} from '../controllers/nodeController.js';
import {
  generateDeviations,
  createCustomDeviation,
  getDeviationById,
  updateDeviation,
  deleteDeviation,
} from '../controllers/deviationController.js';
import { suggestHazardContent } from '../controllers/aiController.js';

const router = Router();

// HAZOP reference rules & risk matrix config
router.get('/config', getConfig);

// Studies
router.get('/studies', listStudies);
router.post('/studies', createStudy);
router.get('/studies/:id', getStudyById);
router.delete('/studies/:id', deleteStudy);

// Nodes
router.post('/studies/:studyId/nodes', createNode);
router.get('/nodes/:id', getNodeById);
router.put('/nodes/:id', updateNode);
router.delete('/nodes/:id', deleteNode);

// Deviations
router.post('/nodes/:nodeId/deviations/generate', generateDeviations);
router.post('/nodes/:nodeId/deviations', createCustomDeviation);
router.get('/deviations/:id', getDeviationById);
router.put('/deviations/:id', updateDeviation);
router.delete('/deviations/:id', deleteDeviation);

// AI Hazard Drafting
router.post('/ai/suggest', suggestHazardContent);

export default router;