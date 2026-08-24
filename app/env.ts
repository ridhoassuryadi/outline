// oxlint-disable no-explicit-any -- window.env is a server-injected boundary with mixed value types
declare global {
  interface Window {
    env: Record<string, any>;
  }
}
if (!window.env) {
  throw new Error(
    "Config could not be parsed. Check the application configuration and try again."
  );
}
const env: Record<string, any> & {
  isDevelopment: boolean;
  isTest: boolean;
  isProduction: boolean;
} = {
  ...window.env,
  isDevelopment: window.env.ENVIRONMENT === "development",
  isTest: window.env.ENVIRONMENT === "test",
  isProduction: window.env.ENVIRONMENT === "production",
};
export default env;
