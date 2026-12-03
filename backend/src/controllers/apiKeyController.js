import {
  createApiKey,
  listApiKeys,
  revokeApiKey
} from "../services/apiKeyService.js";

export const createKey = async (req, res, next) => {
  try {
    const name =
      typeof req.body?.name === "string"
        ? req.body.name.trim()
        : "";

    if (!name) {
      return res.status(400).json({
        success: false,
        code: "INVALID_NAME",
        message: "Provide a name for the API key."
      });
    }

    if (name.length > 80) {
      return res.status(400).json({
        success: false,
        code: "INVALID_NAME",
        message: "API key name must be 80 characters or fewer."
      });
    }

    const key = await createApiKey(req.userId, name);

    return res.status(201).json({
      success: true,
      message:
        "API key created. Copy the secret now — it is only shown once.",
      key
    });

  } catch (error) {
    return next(error);
  }
};

export const listKeys = async (req, res, next) => {
  try {
    const keys = await listApiKeys(req.userId);

    return res.status(200).json({
      success: true,
      count: keys.length,
      keys
    });

  } catch (error) {
    return next(error);
  }
};

export const revokeKey = async (req, res, next) => {
  try {
    const key = await revokeApiKey(
      req.userId,
      req.params.keyId
    );

    return res.status(200).json({
      success: true,
      message: "API key revoked.",
      key
    });

  } catch (error) {
    return next(error);
  }
};
