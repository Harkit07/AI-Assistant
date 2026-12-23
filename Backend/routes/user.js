import express from "express";
import { body } from "express-validator";
import { rateLimit } from "express-rate-limit";
import { OAuth2Client } from "google-auth-library";
import { authUser } from "../middleware.js";
import validate from "../services/validationResult.js";
import User from "../models/user.js";
import createUser from "../services/user.js";
import BlacklistToken from "../models/blacklistToken.js";

const router = express.Router();
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// 10 failed attempts per IP in 15 minutes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  message: { message: "Too many attempts, please try again later." },
});

const sanitizeUser = (user) => {
  const safe =
    typeof user.toObject === "function" ? user.toObject() : { ...user };
  delete safe.password;
  return safe;
};

const setAuthCookie = (res, token) => {
  res.cookie("token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "Strict",
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });
};

/**
 * Accepts either:
 *  - credential: Google ID token (JWT) from Google Identity Services
 *  - accessToken: OAuth2 access token from Google implicit flow
 */
const getGooglePayload = async ({ credential, accessToken }) => {
  if (credential) {
    if (!process.env.GOOGLE_CLIENT_ID) {
      throw new Error("GOOGLE_CLIENT_ID is not configured");
    }
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    return ticket.getPayload();
  }

  if (accessToken) {
    if (!process.env.GOOGLE_CLIENT_ID) {
      throw new Error("GOOGLE_CLIENT_ID is not configured");
    }

    // Reject tokens that Google issued to any other app
    const info = await googleClient.getTokenInfo(accessToken);
    if (info.aud !== process.env.GOOGLE_CLIENT_ID) {
      throw new Error("Google token was not issued for this app");
    }

    const response = await fetch(
      "https://www.googleapis.com/oauth2/v3/userinfo",
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    );

    if (!response.ok) {
      throw new Error("Invalid Google access token");
    }

    const data = await response.json();
    return {
      sub: data.sub,
      email: data.email,
      email_verified: data.email_verified,
      name: data.name,
      picture: data.picture,
    };
  }

  throw new Error("Missing Google credential");
};

router.post(
  "/signup",
  authLimiter,
  [
    body("email").isEmail().withMessage("Invalid Email"),
    body("name").isLength({ min: 3 }).withMessage("Name contain 3 characters"),
    body("password")
      .isLength({ min: 8 })
      .withMessage("Password must contain 8 characters"),
  ],
  validate,
  async (req, res) => {
    try {
      const { name, email, password } = req.body;

      const isUserAlreadyExist = await User.findOne({ email });
      if (isUserAlreadyExist) {
        return res.status(400).json({ message: "User already exist" });
      }

      const hashedPassword = await User.hashPassword(password);

      const user = await createUser({
        name,
        email,
        password: hashedPassword,
      });

      const token = user.generateAuthToken();
      setAuthCookie(res, token);

      res.status(200).json({ token, user: sanitizeUser(user) });
    } catch (error) {
      console.log(error);
      return res.status(500).json({ error: "Unable to Signup" });
    }
  },
);

router.post(
  "/login",
  authLimiter,
  [
    body("email").isEmail().withMessage("Invalid Email"),
    body("password")
      .isLength({ min: 8 })
      .withMessage("Password must contain 8 characters"),
  ],
  validate,
  async (req, res) => {
    try {
      const { email, password } = req.body;

      const user = await User.findOne({ email }).select("+password");
      if (!user || !user.password) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      const isMatch = await user.comparePassword(password);
      if (!isMatch) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      const token = user.generateAuthToken();
      setAuthCookie(res, token);

      res.status(200).json({ token, user: sanitizeUser(user) });
    } catch (error) {
      console.log(error);
      return res.status(500).json({ error: "Unable to Login" });
    }
  },
);

router.post("/google", authLimiter, async (req, res) => {
  const { credential, accessToken } = req.body || {};

  if (!credential && !accessToken) {
    return res.status(400).json({ message: "Missing Google credential" });
  }

  try {
    const payload = await getGooglePayload({ credential, accessToken });

    if (!payload?.email) {
      return res.status(400).json({ message: "Google account has no email" });
    }

    if (payload.email_verified === false) {
      return res
        .status(400)
        .json({ message: "Google email is not verified" });
    }

    const googleId = payload.sub;
    let user = await User.findOne({ email: payload.email });

    if (!user) {
      user = await User.create({
        name: payload.name || payload.email.split("@")[0],
        email: payload.email,
        googleId,
        picture: payload.picture,
        authProvider: "google",
      });
    } else if (!user.googleId) {
      // Link existing local account with the Google account.
      // updateOne avoids running required-password validation
      // (local users already have a password in DB).
      await User.updateOne(
        { _id: user._id },
        {
          $set: {
            googleId,
            ...(payload.picture ? { picture: payload.picture } : {}),
          },
        },
      );
      user.googleId = googleId;
      if (payload.picture) user.picture = payload.picture;
    }

    const token = user.generateAuthToken();
    setAuthCookie(res, token);

    return res.status(200).json({ token, user: sanitizeUser(user) });
  } catch (error) {
    console.error("Google auth failed:", error);
    return res.status(401).json({ message: "Google authentication failed" });
  }
});

router.get("/profile", authUser, async (req, res) => {
  try {
    if (!req.user) {
      return res.status(404).json({ message: "User not found" });
    }

    const user = await User.findById(req.user._id);

    res.status(200).json({
      message: "User profile fetched successfully",
      user: sanitizeUser(user),
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ error: "Unable to fetch user" });
  }
});

router.get("/logout", authUser, async (req, res) => {
  try {
    const token =
      req.cookies?.token ||
      (req.headers.authorization
        ? req.headers.authorization.split(" ")[1]
        : null);

    res.clearCookie("token", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "Strict",
    });

    if (token) {
      await BlacklistToken.create({ token });
    }

    res.status(200).json({ message: "Logged out" });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ error: "Unable to Logout" });
  }
});

export default router;
