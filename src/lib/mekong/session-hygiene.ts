type Dependencies = {
  cancelQueries: () => Promise<unknown>;
  clear: () => void;
  signOut: (scope: "local" | "global") => Promise<{ error: { message: string } | null }>;
  navigate: () => Promise<unknown>;
};
export async function endAccountSession(deps: Dependencies, scope: "local" | "global" = "global") {
  await deps.cancelQueries();
  deps.clear();
  const result = await deps.signOut(scope);
  if (result.error) throw new Error(result.error.message);
  await deps.navigate();
}