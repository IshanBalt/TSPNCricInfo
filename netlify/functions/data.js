const { getStore } = require("@netlify/blobs");

const isValidPayload = (payload) => {
  if (!payload || typeof payload !== "object") {
    return false;
  }
  return Array.isArray(payload.players)
    && payload.records
    && typeof payload.records === "object"
    && payload.ratings
    && typeof payload.ratings === "object";
};

const formatError = (error) => {
  const message = error?.message || String(error || "Unknown error");
  if (message.includes("NETLIFY_BLOBS_CONTEXT")) {
    return "Netlify Blobs not enabled for this site.";
  }
  return message;
};

exports.handler = async (event) => {
  const siteID = process.env.NETLIFY_SITE_ID;
  const token = process.env.NETLIFY_API_TOKEN;
  const hasBlobsContext = Boolean(process.env.NETLIFY_BLOBS_CONTEXT);
  let store;
  try {
    if (siteID && token) {
      store = getStore("tspn-data", { siteID, token });
    } else if (hasBlobsContext) {
      store = getStore("tspn-data");
    } else {
      return {
        statusCode: 500,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          error:
            "Netlify Blobs missing credentials. Set NETLIFY_SITE_ID/NETLIFY_API_TOKEN or enable NETLIFY_BLOBS_CONTEXT.",
        }),
      };
    }
  } catch (error) {
    return {
      statusCode: 500,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ error: formatError(error) }),
    };
  }

  if (event.httpMethod === "GET") {
    try {
      const data = await store.get("latest", { type: "json" });
      return {
        statusCode: 200,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data || {}),
      };
    } catch (error) {
      return {
        statusCode: 500,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ error: formatError(error) }),
      };
    }
  }

  if (event.httpMethod === "POST") {
    let payload;
    try {
      payload = JSON.parse(event.body || "{}");
    } catch (error) {
      return {
        statusCode: 400,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ error: "Invalid JSON." }),
      };
    }

    if (!isValidPayload(payload)) {
      return {
        statusCode: 400,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ error: "Missing required fields." }),
      };
    }

    const stored = {
      players: payload.players,
      records: payload.records,
      ratings: payload.ratings,
      updatedAt: payload.updatedAt || new Date().toISOString(),
    };

    try {
      await store.set("latest", stored, { metadata: { updatedAt: stored.updatedAt } });
    } catch (error) {
      return {
        statusCode: 500,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ error: formatError(error) }),
      };
    }

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ok: true, updatedAt: stored.updatedAt }),
    };
  }

  return {
    statusCode: 405,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ error: "Method not allowed." }),
  };
};
