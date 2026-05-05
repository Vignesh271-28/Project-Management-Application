const Ticket = require('../models/Ticket');
const Task = require('../models/Task');      // ✅ ADD THIS
const User = require('../models/User');
const Notification = require('../models/Notification');
const { ApiError } = require('../utils/ApiError');
const { ApiResponse } = require('../utils/ApiResponse');

const raiseTicket = async (req, res, next) => {
  try {
    const { title, description, category, assignedTo } = req.body;

    if (!title) throw new ApiError(400, 'Ticket title is required');

    if (assignedTo) {
      const assignee = await User.findById(assignedTo);
      if (!assignee) throw new ApiError(404, 'Assigned user not found');
    }

    const ticket = await Ticket.create({
      title,
      description,
      category: category || 'other',
      raisedBy: req.user._id,
      assignedTo: assignedTo || null,
    });

    // ✅ Create a task regardless of assignee so it's always "clickable" and manageable
    await Task.create({
      title: `[Ticket] ${title}`,
      description: description || '',
      type: 'task',
      priority: 'medium',
      status: 'todo',
      assignees: assignedTo ? [assignedTo] : [],
      assignedBy: req.user._id,
      createdBy: req.user._id,
      isApproved: true,
      approvalStatus: 'approved',
      ticketRef: ticket._id,
    });

    // Optimization: Handle notifications in a more efficient way
    const handleNotifications = async () => {
      try {
        if (assignedTo && assignedTo.toString() !== req.user._id.toString()) {
          const notification = await Notification.create({
            recipient: assignedTo,
            sender: req.user._id,
            type: 'ticket_raised',
            message: `${req.user.name} raised a ticket assigned to you: "${title}"`,
            link: `/settings?tab=raise-ticket`,
          });
          req.app.get('io').to(assignedTo.toString()).emit('new-notification', notification);
        } else if (!assignedTo) {
          const admins = await User.find({ role: 'admin' }).select('_id');
          const notificationData = admins
            .filter(admin => admin._id.toString() !== req.user._id.toString())
            .map(admin => ({
              recipient: admin._id,
              sender: req.user._id,
              type: 'ticket_raised',
              message: `${req.user.name} raised a ticket: "${title}"`,
              link: `/settings?tab=raise-ticket`,
            }));

          if (notificationData.length > 0) {
            const notifications = await Notification.insertMany(notificationData);
            notifications.forEach(notif => {
              req.app.get('io').to(notif.recipient.toString()).emit('new-notification', notif);
            });
          }
        }
      } catch (err) {
        console.error('Failed to send notifications:', err);
      }
    };

    // Trigger notifications (not awaiting to speed up response)
    handleNotifications();

    // Use document.populate instead of finding again
    await ticket.populate([
      { path: 'raisedBy', select: 'name avatar' },
      { path: 'assignedTo', select: 'name avatar' }
    ]);

    res.status(201).json(new ApiResponse(201, ticket, 'Ticket raised successfully'));
  } catch (error) {
    next(error);
  }
};

// ── Get tickets (own tickets for developer, all for admin/manager) ────────────
const getTickets = async (req, res, next) => {
  try {
    const isManagerOrOwner = ['admin', 'manager'].includes(req.user.role);

    const query = isManagerOrOwner
      ? { $or: [{ raisedBy: req.user._id }, { assignedTo: null }] }
      : { raisedBy: req.user._id };

    const tickets = await Ticket.find(query)
      .populate('raisedBy', 'name avatar')
      .populate('assignedTo', 'name avatar')
      .sort({ createdAt: -1 });

    // ✅ Find associated task for each ticket to allow "opening" it in the UI
    const ticketsWithTaskId = await Promise.all(tickets.map(async (ticket) => {
      const task = await Task.findOne({ ticketRef: ticket._id }).select('_id');
      return { ...ticket._doc, taskId: task ? task._id : null };
    }));

    res.status(200).json(new ApiResponse(200, ticketsWithTaskId));
  } catch (error) {
    next(error);
  }
};

// ── Update ticket status (admin/manager only) ────────────────────────────────
const updateTicket = async (req, res, next) => {
  try {
    const isManagerOrOwner = ['admin', 'manager'].includes(req.user.role);
    if (!isManagerOrOwner) throw new ApiError(403, 'Only admins and managers can update tickets');

    const ticket = await Ticket.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    )
      .populate('raisedBy', 'name avatar')
      .populate('assignedTo', 'name avatar');

    if (!ticket) throw new ApiError(404, 'Ticket not found');

    // Notify the person who raised the ticket
    if (ticket.raisedBy._id.toString() !== req.user._id.toString()) {
      const notification = await Notification.create({
        recipient: ticket.raisedBy._id,
        sender: req.user._id,
        type: 'ticket_updated',
        message: `Your ticket "${ticket.title}" has been updated to ${req.body.status || 'updated'}`,
        link: `/settings?tab=raise-ticket`,
      });
      req.app.get('io').to(ticket.raisedBy._id.toString()).emit('new-notification', notification);
    }

    res.status(200).json(new ApiResponse(200, ticket, 'Ticket updated successfully'));
  } catch (error) {
    next(error);
  }
};

module.exports = { raiseTicket, getTickets, updateTicket };