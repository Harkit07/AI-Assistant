import express from "express";
import Thread from "../models/Thread.js";
import { authUser } from "../middleware.js";
import { streamChat, LLMError } from "../utils/llm.js";
import { chatLimiter, dailyBudget, addUsage } from "../utils/limits.js";
import { SYSTEM_PROMPT } from "../prompts/system.js";

const router = express.Router();

// Get all threads
router.get("/thread", authUser, async (req, res) => {
  try {
    const threads = await Thread.find({ userId: req.user._id }).sort({
      updatedAt: -1,
    });
    res.status(200).json(threads);
  } catch (err) {
    console.log(err);
    return res.status(500).json({ error: "Failed to fetch threads" });
  }
});

router.get("/thread/:threadId", authUser, async (req, res) => {
  const { threadId } = req.params;

  try {
    const thread = await Thread.findOne({ threadId, userId: req.user._id });

    if (!thread) {
      return res.status(404).json({ error: "Thread not found" });
    }

    return res.status(200).json(thread.messages);
  } catch (err) {
    console.log(err);
    return res.status(500).json({ error: "Failed to fetch chat" });
  }
});

router.delete("/thread/:threadId", authUser, async (req, res) => {
  const { threadId } = req.params;

  try {
    const deletedThread = await Thread.findOneAndDelete({
      threadId,
      userId: req.user._id,
    });

    if (!deletedThread) {
      return res.status(404).json({ error: "Thread not found" });
    }

    return res.status(200).json({ success: "Thread deleted successfully" });
  } catch (err) {
    console.log(err);
    return res.status(500).json({ error: "Failed to delete thread" });
  }
});

router.post("/chat", authUser, chatLimiter, dailyBudget, async (req, res) => {
  const { threadId, message } = req.body;

  if (!threadId || !message) {
    return res.status(400).json({ error: "missing required fields" });
  }

  const sendEvent = (event) => {
    res.write(`data: ${JSON.stringify(event)}\n\n`);
  };

  try {
    let thread = await Thread.findOne({ threadId, userId: req.user._id });

    if (!thread) {
      thread = new Thread({
        threadId,
        userId: req.user._id,
        title: String(message).trim().slice(0, 60) || "New Chat",
        messages: [{ role: "user", content: message }],
      });
    } else {
      thread.messages.push({ role: "user", content: message });
    }

    // Save first, so the question is kept even if the AI call fails
    thread.updatedAt = new Date();
    await thread.save();

    const history = thread.messages
      .slice(-10)
      .map((m) => ({ role: m.role, content: m.content }));

    res.set({
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    });
    res.flushHeaders();

    // Stop the AI call if the browser disconnects or it takes too long
    const client = new AbortController();
    res.on("close", () => client.abort());

    const { content, usage } = await streamChat({
      messages: [{ role: "system", content: SYSTEM_PROMPT }, ...history],
      signal: AbortSignal.any([client.signal, AbortSignal.timeout(90_000)]),
      onToken: (token) => sendEvent({ token }),
    });

    await addUsage(req.user._id, usage?.total_tokens ?? 0).catch(console.error);

    if (!content) {
      sendEvent({ error: "Empty reply from AI", code: "EMPTY_RESPONSE" });
      return res.end();
    }

    thread.messages.push({ role: "assistant", content });
    thread.updatedAt = new Date();
    await thread.save();

    sendEvent({ done: true });
    return res.end();
  } catch (err) {
    if (res.destroyed) return; // the user left
    console.error("Chat completion failed:", err);
    if (res.headersSent) {
      sendEvent({
        error: err instanceof LLMError ? err.message : "Chat completion failed",
        code: err instanceof LLMError ? err.code : "PROVIDER_ERROR",
      });
      return res.end();
    }
    return res.status(500).json({ error: "something went wrong" });
  }
});

export default router;
