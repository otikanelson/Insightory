const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/authenticate');
const tenantFilter = require('../middleware/tenantFilter');
const { getActivity } = require('../controllers/activityController');

router.use(authenticate);
router.use(tenantFilter);

router.get('/', getActivity);

module.exports = router;
