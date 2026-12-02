const axios = require("axios");
const BaseAdapter = require("./base.adapter");

class FreeLLMApiAdapter extends BaseAdapter {
  constructor() {
    super("freellmapi", { defaultModel: "auto" });
    this.defaultModel = "auto";
  }

  async generate(messages, options = {}) {
    const apiKey = options.apiKey || process.env.FREELLMAPI_API_KEY;
    if (!apiKey) {
      throw new Error("FREELLMAPI_API_KEY is not configured");
    }

    const formattedMessages = Array.isArray(messages)
      ? messages
      : [{ role: "user", content: String(messages) }];

    const candidateUrls = [
      process.env.FREELLMAPI_BASE_URL
        ? `${process.env.FREELLMAPI_BASE_URL.replace(/\/+$/, "")}/chat/completions`
        : null,
      "http://localhost:3001/v1/chat/completions",
      "http://127.0.0.1:31415/v1/chat/completions",
    ].filter(Boolean);

    let lastError = null;
    for (const url of Array.from(new Set(candidateUrls))) {
      try {
        const res = await axios.post(
          url,
          {
            model: options.model || this.defaultModel,
            messages: formattedMessages,
            temperature: options.temperature ?? 0.4,
            max_tokens: options.maxTokens || 450,
          },
          {
            headers: {
              Authorization: `Bearer ${apiKey}`,
              "Content-Type": "application/json",
            },
            timeout: options.timeout || 5000,
          },
        );

        const content = res.data?.choices?.[0]?.message?.content;
        if (typeof content === "string" && content.trim()) {
          return {
            content: content.trim(),
            model: res.data?.model || this.defaultModel,
            provider: "freellmapi",
          };
        }
      } catch (err) {
        lastError = err;
      }
    }

    throw lastError || new Error("FreeLLMAPI request failed");
  }
}

module.exports = FreeLLMApiAdapter;
