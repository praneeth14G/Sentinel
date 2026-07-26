import { ParticleField } from "@/components/ParticleField";

/**
 * Full-screen auth shell. No marketing header/footer — the login and signup
 * pages fill the whole viewport as a brand/form split, over the same cursor-
 * reactive particle field as the rest of the site.
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen bg-deep">
      <ParticleField />
      {children}
    </div>
  );
}
