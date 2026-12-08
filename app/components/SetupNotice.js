// Shown when .env.local doesn't have real Supabase values yet.
export default function SetupNotice() {
  return (
    <p className="notice info">
      Supabase isn&apos;t set up yet. Add your project URL and anon key to{" "}
      <code>.env.local</code>, then restart the app. See <code>README.md</code> for the steps.
    </p>
  );
}
