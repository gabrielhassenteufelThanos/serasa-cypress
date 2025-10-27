import { defineConfig } from "cypress";
import createBundler from "@bahmutov/cypress-esbuild-preprocessor";
import { addCucumberPreprocessorPlugin } from "@badeball/cypress-cucumber-preprocessor";
import createEsbuildPlugin from "@badeball/cypress-cucumber-preprocessor/esbuild";
import dotenv from "dotenv";
import OAuth from "oauth-1.0a";
import crypto from "crypto";

dotenv.config();

function makeOAuth() {
  const consumerKey = process.env.OAUTH_CONSUMER_KEY!;
  const consumerSecret = process.env.OAUTH_CONSUMER_SECRET!;
  const token = process.env.OAUTH_TOKEN!;
  const tokenSecret = process.env.OAUTH_TOKEN_SECRET!;

  if (!consumerKey || !consumerSecret || !token || !tokenSecret) {
    throw new Error("Vars OAuth ausentes no .env (OAUTH_CONSUMER_KEY/SECRET, OAUTH_TOKEN/SECRET).");
  }

  const oauth = new OAuth({
    consumer: { key: consumerKey, secret: consumerSecret },
    signature_method: "HMAC-SHA1",
    hash_function(baseString: string, key: string) {
      return crypto.createHmac("sha1", key).update(baseString).digest("base64");
    },
  });

  const tokenPair = { key: token, secret: tokenSecret };
  return { oauth, tokenPair };
}

export default defineConfig({
  e2e: {
    baseUrl: "https://api.trello.com/1",
    specPattern: "cypress/e2e/**/*.feature",
    supportFile: "cypress/support/e2e.ts",
    env: {
      BOARD_NAME: process.env.BOARD_NAME || "QA Board via Cypress (OAuth1)",
      OAUTH_CONSUMER_KEY: process.env.OAUTH_CONSUMER_KEY,
      OAUTH_CONSUMER_SECRET: process.env.OAUTH_CONSUMER_SECRET,
      OAUTH_TOKEN: process.env.OAUTH_TOKEN,
      OAUTH_TOKEN_SECRET: process.env.OAUTH_TOKEN_SECRET,
      cucumber: { stepDefinitions: ["cypress/steps/**/*.ts"] },
    },
    async setupNodeEvents(on, config) {
      await addCucumberPreprocessorPlugin(on, config);

      on(
        "file:preprocessor",
        createBundler({
          plugins: [createEsbuildPlugin(config)],
        })
      );

      on("task", {
        oauthSign(args: {
          method: string;
          url: string;
          data?: Record<string, any>;
          mode: "header" | "body";
        }) {
          const { method, url, data = {}, mode } = args;
          const { oauth, tokenPair } = makeOAuth();

          const authData = oauth.authorize({ url, method, data }, tokenPair);

          if (mode === "header") {
            // Authorization header (para GET)
            return oauth.toHeader(authData); // { Authorization: 'OAuth ...' }
          }

          // Campos OAuth para body x-www-form-urlencoded (POST/DELETE)
          return {
            oauth_consumer_key: authData.oauth_consumer_key,
            oauth_nonce: authData.oauth_nonce,
            oauth_signature_method: authData.oauth_signature_method,
            oauth_timestamp: authData.oauth_timestamp,
            oauth_token: authData.oauth_token,
            oauth_version: authData.oauth_version,
            oauth_signature: authData.oauth_signature,
          };
        },
      });

      return config;
    },
  },
});
