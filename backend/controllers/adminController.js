
const User = require("../models/User");
const Ticket = require("../models/Ticket");
const Comment = require("../models/Comment");
const Activity = require("../models/Activity");

// Admin Dashboard Statistics
const getDashboardStats = async (req, res) => {
  try {
    const [
      totalUsers,
      totalTickets,
      totalComments,
      openTickets,
      inProgressTickets,
      resolvedTickets,
      closedTickets,
      priorityStats,
      recentActivities,
    ] = await Promise.all([
      User.countDocuments({ role: "user" }),
      Ticket.countDocuments(),
      Comment.countDocuments(),
      Ticket.countDocuments({ status: "Open" }),
      Ticket.countDocuments({ status: "In Progress" }),
      Ticket.countDocuments({ status: "Resolved" }),
      Ticket.countDocuments({ status: "Closed" }),

      Ticket.aggregate([
        {
          $group: {
            _id: "$priority",
            count: { $sum: 1 },
          },
        },
      ]),

      Activity.find()
        .populate("user", "name email")
        .populate("ticket", "title status")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
    ]);

    const priorities = {
      Low: 0,
      Medium: 0,
      High: 0,
      Urgent: 0,
    };

    priorityStats.forEach((item) => {
      priorities[item._id] = item.count;
    });

    return res.status(200).json({
      success: true,
      stats: {
        totalUsers,
        totalTickets,
        totalComments,
        openTickets,
        inProgressTickets,
        resolvedTickets,
        closedTickets,
        priorityStats: priorities,
      },
      recentActivities,
    });
  } catch (error) {
    console.error("Dashboard Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load dashboard statistics",
    });
  }
};

// Get All Activity Logs
const getAllActivities = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(
      50,
      Math.max(1, Number(req.query.limit) || 10)
    );

    const skip = (page - 1) * limit;

    const [activities, total] = await Promise.all([
      Activity.find()
        .populate("user", "name email role")
        .populate("ticket", "title status priority")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      Activity.countDocuments(),
    ]);

    return res.status(200).json({
      success: true,
      total,
      page,
      pages: Math.ceil(total / limit),
      activities,
    });
  } catch (error) {
    console.error("Activity Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch activity logs",
    });
  }
};

module.exports = {
  getDashboardStats,
  getAllActivities,
};
