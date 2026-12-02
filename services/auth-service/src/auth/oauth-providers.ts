export function getOAuthProviderAvailability() {
  return {
    github: Boolean(process.env.GITHUB_CLIENT_ID?.trim()),
    google: Boolean(process.env.GOOGLE_CLIENT_ID?.trim()),
    intra42: Boolean(process.env.INTR42_CLIENT_ID?.trim()),
  };
}
