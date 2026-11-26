
const mongoose = require("mongoose");
const Ticket = require("../models/Ticket");
const Comment = require("../models/Comment");
const Activity = require("../models/Activity");

// Check whether user can access this ticket
const checkTicketAccess = async (ticketId, user) => {
  if (!mongoose.isValidObjectId(ticketId)) {
    return { error: "INVALID_ID" };
  }

  const ticket = await Ticket.findById(ticketId);

  if (!ticket) {
    return { error: "NOT_FOUND" };
  }

  const isOwner = ticket.user.toString() === user.id.toString();
  const isAdmin = user.role === "admin";

  if (!isOwner && !isAdmin) {
    return { error: "FORBIDDEN" };
  }

  return { ticket };
};

// 1. Add Comment / Admin Reply
const addComment = async (req, res) => {
  try {
    const { ticketId } = req.params;
    const { message } = req.body;

    const access = await checkTicketAccess(ticketId, req.user);

    if (access.error === "INVALID_ID") {
      return res.status(400).json({
        success: false,
        message: "Invalid ticket ID",
      });
    }

    if (access.error === "NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "Ticket not found",
      });
    }

    if (access.error === "FORBIDDEN") {
      return res.status(403).json({
        success: false,
        message: "You cannot comment on this ticket",
      });
    }

    const comment = await Comment.create({
      ticket: access.ticket._id,
      user: req.user.id,
      message,
    });

    await comment.populate("user", "name email role");

    await Activity.create({
      action: "COMMENT_ADDED",
      ticket: access.ticket._id,
      user: req.user.id,
      details: {
        commentId: comment._id,
        message: "A comment was added",
      },
    });

    return res.status(201).json({
      success: true,
      message: "Comment added successfully",
      comment,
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
      message: "Failed to add comment",
    });
  }
};

// 2. Get Comments of a Ticket
const getComments = async (req, res) => {
  try {
    const { ticketId } = req.params;

    const access = await checkTicketAccess(ticketId, req.user);

    if (access.error === "INVALID_ID") {
      return res.status(400).json({
        success: false,
        message: "Invalid ticket ID",
      });
    }

    if (access.error === "NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "Ticket not found",
      });
    }

    if (access.error === "FORBIDDEN") {
      return res.status(403).json({
        success: false,
        message: "You cannot view these comments",
      });
    }

    const comments = await Comment.find({
      ticket: access.ticket._id,
    })
      .populate("user", "name email role")
      .sort({ createdAt: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      total: comments.length,
      comments,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch comments",
    });
  }
};

module.exports = {
  addComment,
  getComments,
};
