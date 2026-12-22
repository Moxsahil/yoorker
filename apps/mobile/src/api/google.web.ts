export async function googleIdToken(): Promise<string | null> {
  throw new Error("Google sign-in works in the app on your phone.");
}

export async function googleSignOut(): Promise<void> {}
