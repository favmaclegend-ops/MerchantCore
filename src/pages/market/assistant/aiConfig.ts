/** AI config is server-side now. The frontend only knows the server is reachable. */
export const aiConfig = {
  // Kept for UI labels; actual provider/model comes from the server response.
  provider: "server" as const,
};
