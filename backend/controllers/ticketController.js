
const mongoose = require("mongoose");
const Ticket = require("../models/Ticket");
const Activity = require("../models/Activity");

// 1. Create Ticket
const createTicket = async (req, res) => {
  try {
    const { title, description, category, priority } = req.body;

    const ticket = await Ticket.create({
      title,
      description,
      category,
      priority: priority || "Medium",
      user: req.user.id,
    });

    await Activity.create({
      action: "TICKET_CREATED",
      ticket: ticket._id,
      user: req.user.id,
      details: { title: ticket.title },
    });

    return res.status(201).json({
      success: true,
      message: "Ticket created successfully",
      ticket,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to create ticket",
    });
  }
};

// 2. Get Tickets
// User: only own tickets
// Admin: all tickets
const getTickets = async (req, res) => {
  try {
    const {
      status,
      priority,
      search,
      page = 1,
      limit = 10,
      sort = "newest",
    } = req.query;

    const filter = {};

    if (req.user.role !== "admin") {
      filter.user = req.user.id;
    }

    if (status) filter.status = status;
    if (priority) filter.priority = priority;

    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ];
    }

    const currentPage = Math.max(1, Number(page) || 1);
    const pageLimit = Math.min(50, Math.max(1, Number(limit) || 10));
    const skip = (currentPage - 1) * pageLimit;

    const sortOption =
      sort === "oldest" ? { createdAt: 1 } : { createdAt: -1 };

    const [tickets, total] = await Promise.all([
      Ticket.find(filter)
        .populate("user", "name email")
        .populate("assignedTo", "name email")
        .sort(sortOption)
        .skip(skip)
        .limit(pageLimit)
        .lean(),

      Ticket.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      total,
      page: currentPage,
      pages: Math.ceil(total / pageLimit),
      tickets,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch tickets",
    });
  }
};

// 3. Get Single Ticket
const getTicketById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid ticket ID",
      });
    }

    const ticket = await Ticket.findById(id)
      .populate("user", "name email")
      .populate("assignedTo", "name email");

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: "Ticket not found",
      });
    }

    const ownerId = ticket.user._id.toString();
    const isOwner = ownerId === req.user.id.toString();
    const isAdmin = req.user.role === "admin";

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to view this ticket",
      });
    }

    return res.status(200).json({
      success: true,
      ticket,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch ticket",
    });
  }
};

// 4. Update Own Ticket
// User can edit only Open tickets
const updateTicket = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid ticket ID",
      });
    }

    const ticket = await Ticket.findById(id);

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: "Ticket not found",
      });
    }

    if (ticket.user.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You can only edit your own tickets",
      });
    }

    if (ticket.status !== "Open") {
      return res.status(400).json({
        success: false,
        message: "Only Open tickets can be edited",
      });
    }

    const allowedFields = ["title", "description", "category", "priority"];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        ticket[field] = req.body[field];
      }
    }

    await ticket.save();

    await Activity.create({
      action: "TICKET_UPDATED",
      ticket: ticket._id,
      user: req.user.id,
      details: { message: "Ticket details updated" },
    });

    return res.status(200).json({
      success: true,
      message: "Ticket updated successfully",
      ticket,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to update ticket",
    });
  }
};

// 5. Delete Own Ticket
// User can delete only Open tickets
const deleteTicket = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid ticket ID",
      });
    }

    const ticket = await Ticket.findById(id);

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: "Ticket not found",
      });
    }

    if (ticket.user.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You can only delete your own tickets",
      });
    }

    if (ticket.status !== "Open") {
      return res.status(400).json({
        success: false,
        message: "Only Open tickets can be deleted",
      });
    }

    await Activity.create({
      action: "TICKET_DELETED",
      ticket: ticket._id,
      user: req.user.id,
      details: { title: ticket.title },
    });

    await ticket.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Ticket deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to delete ticket",
    });
  }
};

// 6. Admin: Update Ticket Status and Priority
const adminUpdateTicket = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, priority } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid ticket ID",
      });
    }

    if (status === undefined && priority === undefined) {
      return res.status(400).json({
        success: false,
        message: "Provide status or priority to update",
      });
    }

    const ticket = await Ticket.findById(id);

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: "Ticket not found",
      });
    }

    const oldStatus = ticket.status;

    if (status !== undefined) ticket.status = status;
    if (priority !== undefined) ticket.priority = priority;

    await ticket.save();

    const statusChanged = oldStatus !== ticket.status;

    await Activity.create({
      action: statusChanged
        ? ticket.status === "Resolved"
          ? "TICKET_RESOLVED"
          : "STATUS_CHANGED"
        : "TICKET_UPDATED",
      ticket: ticket._id,
      user: req.user.id,
      details: {
        oldStatus,
        newStatus: ticket.status,
        priority: ticket.priority,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Ticket updated by admin",
      ticket,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Admin update failed",
    });
  }
};

module.exports = {
  createTicket,
  getTickets,
  getTicketById,
  updateTicket,
  deleteTicket,
  adminUpdateTicket,
};
