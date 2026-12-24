import { Link } from "react-router-dom";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import tick3tLogo from "@assets/tick3t-light_1786308665024.png";

const navGroups = [
  {
    title: "Discover",
    links: [
      { label: "Browse Events", to: "/events" },
      { label: "Marketplace", to: "/marketplace" },
      { label: "My Tickets", to: "/vault" },
    ],
  },
  {
    title: "Organize",
    links: [
      { label: "Create Event", to: "/create-event" },
      { label: "Become an Organizer", to: "/upgrade-to-organizer" },
      { label: "Organizer Dashboard", to: "/organizer-dashboard" },
    ],
  },
  {
    title: "Developers",
    links: [
      { label: "Developer Portal", to: "/developers" },
      { label: "API & SDKs", to: "/developers" },
      { label: "Token Gating", to: "/developers" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "Help Center", to: "/support" },
      { label: "Contact Us", to: "/support" },
    ],
  },
];

const Footer = () => {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const logoClass = mounted && resolvedTheme !== "dark" ? "invert" : "";
  return (
    <footer className="relative overflow-hidden border-t border-border/40 bg-background">
      {/* subtle gradient accent */}
      <div className="pointer-events-none absolute inset-x-0 -top-px h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent" />
      <div className="pointer-events-none absolute -top-32 left-1/2 h-64 w-[80%] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />

      <div className="container relative mx-auto px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid gap-5 md:grid-cols-12">
          {/* Brand */}
          <div className="md:col-span-5">
            <Link to="/" className="relative inline-flex items-center">
              <img
                src={tick3tLogo}
                alt="Tick3t"
                className={`h-9 w-auto transition-opacity duration-300 ${logoClass}`}
              />
              {mounted && resolvedTheme !== "dark" && (
                <img
                  src={tick3tLogo}
                  alt=""
                  aria-hidden
                  className="absolute h-9 w-auto"
                  style={{ clipPath: "inset(0 75% 0 0)" }}
                />
              )}
            </Link>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
              Life happens live.
            </p>


          </div>

          {/* Link groups */}
          <div className="grid grid-cols-1 gap-2 md:col-span-7 md:grid-cols-4 md:gap-4">
            {navGroups.map((g) => (
              <details key={g.title} className="group border-b border-border/40 pb-2 md:border-0">
                <summary className="cursor-pointer py-2 text-sm font-semibold text-foreground">{g.title}</summary>
                <ul className="space-y-2 pb-2">
                  {g.links.map((l) => (
                    <li key={l.label}><Link to={l.to} className="text-sm text-muted-foreground hover:text-foreground">{l.label}</Link></li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
        </div>

        <div className="mt-4 flex flex-col items-start justify-between gap-3 border-t border-border/40 pt-3 sm:flex-row sm:items-center">
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} Tick3t. All rights reserved.
          </p>

        </div>
      </div>
    </footer>
  );
};

export default Footer;
