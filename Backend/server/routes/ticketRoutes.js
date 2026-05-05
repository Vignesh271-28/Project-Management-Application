const express = require('express');
const { raiseTicket, getTickets, updateTicket } = require('../controllers/ticketcontroller');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', getTickets);
router.post('/', raiseTicket);
router.patch('/:id', updateTicket);

module.exports = router;