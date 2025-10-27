import OAuth from "oauth-1.0a";
import crypto from "crypto";

export function getOAuth() {
  const consumerKey = Cypress.env("OAUTH_CONSUMER_KEY");
  const consumerSecret = Cypress.env("OAUTH_CONSUMER_SECRET");
  const token = Cypress.env("OAUTH_TOKEN");
  const tokenSecret = Cypress.env("OAUTH_TOKEN_SECRET");

  if (!consumerKey || !consumerSecret || !token || !tokenSecret) {
    throw new Error("Vars OAuth ausentes no .env");
  }

  const oauth = new OAuth({
    consumer: { key: consumerKey, secret: consumerSecret },
    signature_method: "HMAC-SHA1",
    hash_function(base_string: string, key: string) {
      return crypto.createHmac("sha1", key).update(base_string).digest("base64");
    },
  });

  return { oauth, token: { key: token, secret: tokenSecret } };
}

export function signAsHeader(method: string, url: string, extraData?: Record<string, any>) {
  const { oauth, token } = getOAuth();
  const authData = oauth.authorize({ url, method, data: extraData || {} }, token);
  return oauth.toHeader(authData);
}

export function makeBodyOAuth(method: string, url: string, bodyData: Record<string, any>) {
  const { oauth, token } = getOAuth();
  const authData = oauth.authorize({ url, method, data: bodyData }, token);

  return {
    oauth_consumer_key: authData.oauth_consumer_key,
    oauth_nonce: authData.oauth_nonce,
    oauth_signature_method: authData.oauth_signature_method,
    oauth_timestamp: authData.oauth_timestamp,
    oauth_token: authData.oauth_token,
    oauth_version: authData.oauth_version,
    oauth_signature: authData.oauth_signature,
  };
}
