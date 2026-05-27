exports.handler = async () => {
  const siteID = Boolean(process.env.NETLIFY_SITE_ID);
  const token = Boolean(process.env.NETLIFY_API_TOKEN);
  const blobs = Boolean(process.env.NETLIFY_BLOBS_CONTEXT);

  return {
    statusCode: 200,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      netlifySiteId: siteID,
      netlifyApiToken: token,
      netlifyBlobsContext: blobs,
    }),
  };
};
