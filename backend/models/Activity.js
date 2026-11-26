
const mongoose = require("mongoose");

const activitySchema = new mongoose.Schema(
  {
    
action: {
  type: String,
  enum: [
    "TICKET_CREATED",
    "TICKET_UPDATED",
    "STATUS_CHANGED",
    "COMMENT_ADDED",
    "TICKET_RESOLVED",
    "TICKET_DELETED"
  ],
  required: true
},


    ticket: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Ticket",
      default: null,
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    details: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

activitySchema.index({ createdAt: -1 });
activitySchema.index({ ticket: 1, createdAt: -1 });

module.exports = mongoose.model("Activity", activitySchema);
