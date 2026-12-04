import { z } from "zod";

import {
  authenticateUser,
  getPublicUser,
  registerUser
} from "../services/authService.js";

import {
  createPasswordReset,
  resetPasswordWithOtp
} from "../services/passwordResetService.js";

import {
  endSession,
  startSession
} from "../services/sessionService.js";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const signupSchema = z.object({
  name: z
    .string()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name must be 80 characters or fewer"),
  email: z
    .string()
    .max(254, "Email must be 254 characters or fewer")
    .regex(emailPattern, "Enter a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password must be 128 characters or fewer")
});

const loginSchema = z.object({
  email: z
    .string()
    .max(254, "Email must be 254 characters or fewer")
    .regex(emailPattern, "Enter a valid email address"),
  password: z
    .string()
    .min(1, "Password is required")
    .max(128, "Password must be 128 characters or fewer")
});

const forgotPasswordSchema = z.object({
  email: z
    .string()
    .max(254, "Email must be 254 characters or fewer")
    .regex(emailPattern, "Enter a valid email address")
});

const resetPasswordSchema = z.object({
  email: z
    .string()
    .max(254, "Email must be 254 characters or fewer")
    .regex(emailPattern, "Enter a valid email address"),
  otp: z
    .string()
    .regex(/^\d{6}$/, "Reset code must be six digits"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password must be 128 characters or fewer")
});

const normalizeBody = (body = {}) => ({
  name: typeof body.name === "string" ? body.name.trim() : "",
  email:
    typeof body.email === "string"
      ? body.email.trim().toLowerCase()
      : "",
  password:
    typeof body.password === "string" ? body.password : ""
});

export const signup = async (req, res, next) => {
  try {
    const validation = signupSchema.safeParse(
      normalizeBody(req.body)
    );

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid account details",
        errors: validation.error.issues
      });
    }

    const user = await registerUser(validation.data);

    await startSession(req, res, user.id);

    return res.status(201).json({
      success: true,
      message: "Account created",
      user
    });

  } catch (error) {
    return next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const validation = loginSchema.safeParse(
      normalizeBody(req.body)
    );

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid login details",
        errors: validation.error.issues
      });
    }

    const user = await authenticateUser(validation.data);

    await startSession(req, res, user.id);

    return res.status(200).json({
      success: true,
      message: "Signed in",
      user
    });

  } catch (error) {
    return next(error);
  }
};

export const forgotPassword = async (req, res, next) => {
  try {
    const validation = forgotPasswordSchema.safeParse(
      normalizeBody(req.body)
    );

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid email address",
        errors: validation.error.issues
      });
    }

    const reset = await createPasswordReset(validation.data.email);

    if (!reset) {
      // Same shape as a real request so the endpoint cannot be used
      // to find out which emails have accounts.
      return res.status(200).json({
        success: true,
        message:
          "If an account exists for that email, a reset code is available."
      });
    }

    return res.status(200).json({
      success: true,
      message: `Reset code generated. It expires in ${reset.expiresInMinutes} minutes.`,
      // Demo only: without email delivery the code is returned to the
      // requester and shown in an alert by the console.
      otp: reset.otp,
      expiresInMinutes: reset.expiresInMinutes
    });

  } catch (error) {
    return next(error);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const validation = resetPasswordSchema.safeParse({
      email:
        typeof req.body?.email === "string"
          ? req.body.email.trim().toLowerCase()
          : "",
      otp:
        typeof req.body?.otp === "string"
          ? req.body.otp.trim()
          : "",
      password:
        typeof req.body?.password === "string"
          ? req.body.password
          : ""
    });

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid password reset request",
        errors: validation.error.issues
      });
    }

    await resetPasswordWithOtp(validation.data);

    return res.status(200).json({
      success: true,
      message: "Password updated. Sign in with your new password."
    });

  } catch (error) {
    return next(error);
  }
};

export const logout = async (req, res, next) => {
  try {
    await endSession(req, res);

    return res.status(200).json({
      success: true,
      message: "Signed out"
    });

  } catch (error) {
    return next(error);
  }
};

export const me = async (req, res, next) => {
  try {
    const user = await getPublicUser(req.userId);

    return res.status(200).json({
      success: true,
      user
    });

  } catch (error) {
    return next(error);
  }
};

export const keyInfo = (req, res) => {
  return res.status(200).json({
    success: true,
    key: req.apiKey ?? null
  });
};
