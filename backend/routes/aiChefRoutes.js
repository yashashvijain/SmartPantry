const express = require('express');
const router = express.Router();
const { chatWithAiChef, getAiChefStatus } = require('../controllers/aiChefController');

router.get('/status', getAiChefStatus);
router.post('/', chatWithAiChef);

module.exports = router;
