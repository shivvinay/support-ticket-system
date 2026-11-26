
const express = require("express");
const { body, validationResult } = require("express-validator");

const protect = require("../middleware/auth");

const {
  addComment,
  getComments,
} = require("../controllers/commentController");

const router = express.Router();

const validateRequest = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array(),
    });
  }

  next();
};

// Add comment or admin reply
router.post(
  "/:ticketId",
  protect,
  [
    body("message")
      .trim()
      .notEmpty()
      .withMessage("Message is required")
      .isLength({ min: 1, max: 2000 })
      .withMessage("Message must be between 1 and 2000 characters"),
  ],
  validateRequest,
  addComment
);

// Get ticket comments
router.get("/:ticketId", protect, getComments);

module.exports = router;
