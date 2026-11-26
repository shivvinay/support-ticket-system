
const express = require("express");
const { body, validationResult } = require("express-validator");

const {
  register,
  login,
  logout,
  getMe,
} = require("../controllers/authController");

const protect = require("../middleware/auth");

const router = express.Router();

// Validation middleware
const validateRequest = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array().map((error) => error.msg),
    });
  }

  next();
};

// REGISTER
router.post(
  "/register",
  [
    body("name")
      .trim()
      .isLength({ min: 2, max: 50 })
      .withMessage("Name must be 2-50 characters"),

    body("email")
      .trim()
      .isEmail()
      .withMessage("Valid email is required"),

    body("password")
      .isLength({ min: 6, max: 72 })
      .withMessage("Password must be 6-72 characters"),
  ],
  validateRequest,
  register
);

// LOGIN
router.post(
  "/login",
  [
    body("email")
      .trim()
      .isEmail()
      .withMessage("Valid email is required"),

    body("password")
      .isString()
      .notEmpty()
      .withMessage("Password is required")
      .isLength({ max: 72 })
      .withMessage("Password is too long"),
  ],
  validateRequest,
  login
);

// LOGOUT
router.post("/logout", logout);

// CURRENT USER
router.get("/me", protect, getMe);

module.exports = router;
