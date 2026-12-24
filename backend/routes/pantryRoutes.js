const express = require('express');
const router = express.Router();
const {
  getPantryItems,
  addPantryItem,
  updatePantryItem,
  deletePantryItem,
  getExpirationAlerts
} = require('../controllers/pantryController');

router.get('/alerts', getExpirationAlerts);

router
  .route('/')
  .get(getPantryItems)
  .post(addPantryItem);

router
  .route('/:id')
  .put(updatePantryItem)
  .delete(deletePantryItem);

module.exports = router;

