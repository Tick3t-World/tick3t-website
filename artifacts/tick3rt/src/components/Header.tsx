import { GiftPass as Gift } from "./Tick3tIcons";
import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
  DropdownMenuLabel, DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Menu, User, Calendar, ShoppingBag, LayoutDashboard, Plus, LogOut, Ticket, AtSign, ChevronDown, Home, Bell, Archive, Settings, X, Store } from "lucide-react";
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/components/ui/popover";
import { useAuth } from "@/contexts/AuthContext";
import { useFollow } from "@/contexts/FollowContext";
import { useTheme } from "next-themes";
import ThemeToggle from "@/components/ThemeToggle";
import SettingsDialog from "@/components/SettingsDialog";
import tick3tLogo from "@assets/tick3t-light_1786308665024.png";

const Header = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { user, isOrganizer, logout } = useAuth();
  const { hasUnread, clearUnread } = useFollow();
  const { theme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate("/");
    setIsOpen(false);
  };

  // Dashboard link varies by role
  const dashboardLink = isOrganizer ? "/organizer-dashboard" : "/dashboard";
  const dashboardLabel = isOrganizer ? "Organizer Dashboard" : "Dashboard";

  // Nav items — dashboard lives in the profile dropdown + the standalone "Dashboard" nav link
  const navigationItems = isOrganizer
    ? [
        { href: "/organizer-dashboard", label: "Dashboard", icon: LayoutDashboard },
        { href: "/create-event", label: "Create Event", icon: Plus },
      ]
    : [
        { href: "/events", label: "Events", icon: Calendar },
      ];

  const marketplaceItems = [
    { href: "/marketplace", label: "Ticket Resale", description: "Verified resale market", icon: ShoppingBag, disabled: false },
    { href: "/marketplace/usernames", label: "Usernames", description: "Own your @handle", icon: AtSign, disabled: false },
    { href: "/marketplace/gift-cards-vouchers", label: "Gift cards & vouchers", description: "Send gifts and manage vouchers", icon: Gift, disabled: false },
  ];

  const logoClass = theme === "dark" ? "" : "invert";

  // Initials for avatar
  const initials = user?.name
    ? user.name.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2)
    : "U";

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">

        {/* Logo + role badge */}
        <div className="flex items-center space-x-4">
          <Link to="/" className="flex items-center space-x-2 transition-opacity hover:opacity-80">
            <span className="relative inline-block h-8 w-[110px]">
              <img src={tick3tLogo} alt="Tick3t" className={`absolute inset-0 h-8 w-auto ${logoClass}`} />
              {theme !== "dark" && (
                <img
                  src={tick3tLogo}
                  alt=""
                  aria-hidden
                  className="absolute inset-0 h-8 w-auto"
                  style={{ clipPath: "inset(0 75% 0 0)" }}
                />
              )}
            </span>
          </Link>
          {isOrganizer && (
            <Badge variant="outline" className="hidden text-[10px] sm:inline-flex">Organizer</Badge>
          )}
        </div>

        {/* Desktop nav */}
        <nav className="hidden items-center space-x-6 md:flex">
          {navigationItems.map((item) => (
            <Link
              key={item.href}
              to={item.href}
              className={`flex items-center space-x-1 text-sm font-medium transition-colors hover:text-primary ${location.pathname === item.href ? "text-primary" : ""}`}
            >
              <item.icon className="h-4 w-4" />
              <span>{item.label}</span>
            </Link>
          ))}

          {/* Marketplace dropdown — attendees only */}
          {!isOrganizer && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className={`flex items-center gap-1 text-sm font-medium transition-colors hover:text-primary outline-none ${location.pathname.startsWith("/marketplace") ? "text-primary" : ""}`}
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span>Marketplace</span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-70" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-64">
                <DropdownMenuLabel className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  Browse
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {marketplaceItems.filter((m) => !m.disabled).map((m) => (
                  <DropdownMenuItem key={m.href} asChild>
                    <Link to={m.href} className="flex items-start gap-3 py-2 cursor-pointer">
                      <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10 text-primary shrink-0">
                        <m.icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium leading-tight">{m.label}</p>
                        <p className="text-xs text-muted-foreground">{m.description}</p>
                      </div>
                    </Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          <Link to={user ? "/merchants" : "/auth?merchant=1&mode=signup"} className="flex items-center gap-1 text-sm font-medium hover:text-primary"><Store className="h-4 w-4"/><span>Merchants</span></Link>
          {/* Profile — visible when signed in */}
          {user && (
            <Link
              to={dashboardLink}
              className={`flex items-center space-x-1 text-sm font-medium transition-colors hover:text-primary ${location.pathname === dashboardLink ? "text-primary" : ""}`}
            >
              <User className="h-4 w-4" />
              <span>Profile</span>
            </Link>
          )}
        </nav>

        {/* Desktop right-side actions */}
        <div className="hidden items-center space-x-3 md:flex">
          <ThemeToggle />

          {user ? (
            <div className="flex items-center space-x-2">
              {/* Notification bell — attendees only */}
              {!isOrganizer && (
                <Popover>
                  <PopoverTrigger asChild>
                    <button
                      onClick={clearUnread}
                      className="relative flex h-9 w-9 items-center justify-center rounded-md hover:bg-muted transition-colors"
                      title="Notifications"
                    >
                      <Bell className="h-4 w-4 text-muted-foreground" />
                      {hasUnread && (
                        <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-red-500 ring-2 ring-background" />
                      )}
                    </button>
                  </PopoverTrigger>
                  <PopoverContent align="end" className="w-80 p-0">
                    <div className="flex items-center justify-between px-4 py-3 border-b">
                      <p className="text-sm font-semibold">Notifications</p>
                    </div>
                    <div className="divide-y divide-border/60 max-h-72 overflow-y-auto">
                      <div className="px-4 py-3 flex items-start gap-3">
                        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                          <Bell className="h-3.5 w-3.5 text-primary" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">New event from SoundWave Ent.</p>
                          <p className="text-xs text-muted-foreground mt-0.5">Bass Drop Festival 2025 — tickets on sale now</p>
                          <p className="text-[11px] text-muted-foreground mt-1">2 hours ago</p>
                        </div>
                      </div>
                      <div className="px-4 py-3 flex items-start gap-3">
                        <div className="h-8 w-8 rounded-full bg-amber-500/10 flex items-center justify-center shrink-0 mt-0.5">
                          <Ticket className="h-3.5 w-3.5 text-amber-500" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">Waitlist spot available</p>
                          <p className="text-xs text-muted-foreground mt-0.5">A ticket for Afrobeats Night just dropped</p>
                          <p className="text-[11px] text-muted-foreground mt-1">Yesterday</p>
                        </div>
                      </div>
                      <div className="px-4 py-3 flex items-start gap-3">
                        <div className="h-8 w-8 rounded-full bg-emerald-500/10 flex items-center justify-center shrink-0 mt-0.5">
                          <Calendar className="h-3.5 w-3.5 text-emerald-500" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">Reminder: Jazz in the Park</p>
                          <p className="text-xs text-muted-foreground mt-0.5">Your event starts tomorrow at 6:00 PM</p>
                          <p className="text-[11px] text-muted-foreground mt-1">1 day ago</p>
                        </div>
                      </div>
                    </div>
                    <div className="px-4 py-2.5 border-t">
                      <Link
                        to="/events"
                        className="text-xs text-primary hover:underline underline-offset-2 font-medium"
                      >
                        Browse all events →
                      </Link>
                    </div>
                  </PopoverContent>
                </Popover>
              )}

              {/* Profile dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center gap-2 rounded-full outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                    <Avatar className="h-8 w-8 cursor-pointer ring-2 ring-border hover:ring-primary/50 transition-all">
                      <AvatarFallback className="text-xs font-semibold bg-primary/10 text-primary">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  {/* User info header */}
                  <div className="flex items-center gap-3 px-3 py-2.5">
                    <Avatar className="h-8 w-8 shrink-0">
                      <AvatarFallback className="text-xs font-semibold bg-primary/10 text-primary">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{user.name || "User"}</p>
                      <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                    </div>
                  </div>
                  <DropdownMenuSeparator />

                  <DropdownMenuItem asChild>
                    <Link to="/vault" className="flex items-center gap-2 cursor-pointer">
                      <Archive className="h-4 w-4" />
                      <span>{isOrganizer ? "Ticket Inventory" : "Vault"}</span>
                    </Link>
                  </DropdownMenuItem>

                  {!isOrganizer && (
                    <DropdownMenuItem asChild>
                      <Link to="/marketplace" className="flex items-center gap-2 cursor-pointer">
                        <Ticket className="h-4 w-4" />
                        <span>My Tickets</span>
                      </Link>
                    </DropdownMenuItem>
                  )}

                  <DropdownMenuItem asChild><Link to="/merchants" className="flex items-center gap-2 cursor-pointer"><Store className="h-4 w-4"/><span>Merchant workspace / Register business</span></Link></DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setSettingsOpen(true)}
                    className="flex items-center gap-2 cursor-pointer"
                  >
                    <Settings className="h-4 w-4" />
                    <span>Settings</span>
                  </DropdownMenuItem>

                  <DropdownMenuSeparator />

                  <DropdownMenuItem
                    onClick={handleLogout}
                    className="flex items-center gap-2 cursor-pointer text-destructive focus:text-destructive focus:bg-destructive/10"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Sign out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
            </div>
          ) : (
            <Link to="/auth">
              <Button size="sm">Sign In</Button>
            </Link>
          )}
        </div>

        {/* Mobile: theme toggle + hamburger */}
        <div className="flex items-center space-x-2 md:hidden">
          <ThemeToggle />
          <Sheet open={isOpen} onOpenChange={setIsOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[320px] sm:w-[380px] border-l border-border/50 p-0 bg-background/95 backdrop-blur-xl">
              <div className="flex flex-col h-full">
                {/* Drawer Header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-border/40">
                  <Link to="/" onClick={() => setIsOpen(false)} className="flex items-center gap-2">
                    <span className="relative inline-block h-7 w-[96px]">
                      <img src={tick3tLogo} alt="Tick3t" className={`absolute inset-0 h-7 w-auto ${logoClass}`} />
                      {theme !== "dark" && (
                        <img
                          src={tick3tLogo}
                          alt=""
                          aria-hidden
                          className="absolute inset-0 h-7 w-auto"
                          style={{ clipPath: "inset(0 75% 0 0)" }}
                        />
                      )}
                    </span>
                  </Link>
                </div>

                {/* Navigation Links */}
                <nav className="flex-1 overflow-y-auto px-3 py-4">
                  <div className="space-y-1">
                    {[{ href: "/", label: "Home", icon: Home }, ...navigationItems, {href:user ? '/merchants' : '/auth?merchant=1&mode=signup',label:'Merchants',icon:Store}].map((item) => {
                      const isActive = location.pathname === item.href;
                      return (
                        <Link
                          key={item.href}
                          to={item.href}
                          onClick={() => setIsOpen(false)}
                          className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
                            isActive
                              ? "bg-primary/10 text-primary ring-1 ring-primary/20"
                              : "text-foreground/80 hover:bg-muted hover:text-foreground"
                          }`}
                        >
                          <div className={`flex h-8 w-8 items-center justify-center rounded-md ${
                            isActive ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"
                          }`}>
                            <item.icon className="h-4 w-4" />
                          </div>
                          <span>{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>

                  {!isOrganizer && (
                    <>
                      <div className="mt-4 mb-2 px-3 text-[10px] uppercase tracking-wider text-muted-foreground">
                        Marketplace
                      </div>
                      <div className="space-y-1">
                        {marketplaceItems.map((m) => {
                          const isActive = location.pathname === m.href;
                          if (m.disabled) {
                            return (
                              <button
                                key={m.href}
                                type="button"
                                disabled
                                aria-disabled="true"
                                className="flex w-full cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-muted-foreground/50 opacity-70"
                              >
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted/60 text-muted-foreground/60">
                                  <m.icon className="h-4 w-4" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="leading-tight">{m.label}</p>
                                  <p className="text-[11px] text-muted-foreground/60">{m.description}</p>
                                </div>
                                <span className="shrink-0 text-[9px] font-semibold uppercase tracking-wider text-muted-foreground/60">
                                  Coming soon
                                </span>
                              </button>
                            );
                          }
                          return (
                            <Link
                              key={m.href}
                              to={m.href}
                              onClick={() => setIsOpen(false)}
                              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
                                isActive
                                  ? "bg-primary/10 text-primary ring-1 ring-primary/20"
                                  : "text-foreground/80 hover:bg-muted hover:text-foreground"
                              }`}
                            >
                              <div className={`flex h-8 w-8 items-center justify-center rounded-md ${
                                isActive ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"
                              }`}>
                                <m.icon className="h-4 w-4" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="leading-tight">{m.label}</p>
                                <p className="text-[11px] text-muted-foreground">{m.description}</p>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    </>
                  )}

                  {user && (
                    <>
                      <div className="my-4 border-t border-border/40" />
                      <div className="mt-2 mb-2 px-3 text-[10px] uppercase tracking-wider text-muted-foreground">
                        Account
                      </div>
                      <div className="space-y-1">
                        {!user.isVerified && (
                          <Link to="/verify-email" onClick={() => setIsOpen(false)} className="block rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-muted">
                            Verify email
                          </Link>
                        )}
                        {!isOrganizer && (
                          <Link
                            to={dashboardLink}
                            onClick={() => setIsOpen(false)}
                            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
                              location.pathname === dashboardLink
                                ? "bg-primary/10 text-primary ring-1 ring-primary/20"
                                : "text-foreground/80 hover:bg-muted hover:text-foreground"
                            }`}
                          >
                            <div className={`flex h-8 w-8 items-center justify-center rounded-md ${
                              location.pathname === dashboardLink ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"
                            }`}>
                              <User className="h-4 w-4" />
                            </div>
                            <span>Profile</span>
                          </Link>
                        )}
                        <Link
                          to="/vault"
                          onClick={() => setIsOpen(false)}
                          className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
                            location.pathname === "/vault"
                              ? "bg-primary/10 text-primary ring-1 ring-primary/20"
                              : "text-foreground/80 hover:bg-muted hover:text-foreground"
                          }`}
                        >
                          <div className={`flex h-8 w-8 items-center justify-center rounded-md ${
                            location.pathname === "/vault" ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"
                          }`}>
                            <Archive className="h-4 w-4" />
                          </div>
                          <span>{isOrganizer ? "Ticket Inventory" : "Vault"}</span>
                        </Link>
                      </div>
                    </>
                  )}
                </nav>

                {/* Bottom: user info + sign out */}
                <div className="border-t border-border/40 px-3 py-4">
                  {user ? (
                    <div className="space-y-2">
                      <div className="flex items-center gap-3 px-3 py-2">
                        <Avatar className="h-9 w-9 shrink-0">
                          <AvatarFallback className="text-xs font-semibold bg-primary/10 text-primary">
                            {initials}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{user?.name || "User"}</p>
                          <p className="text-xs text-muted-foreground truncate">{user?.email || ""}</p>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        onClick={handleLogout}
                        className="w-full justify-start gap-3 px-3 text-sm font-medium text-muted-foreground hover:text-destructive hover:bg-destructive/5"
                      >
                        <LogOut className="h-4 w-4" />
                        Sign out
                      </Button>
                    </div>
                  ) : (
                    <Link to="/auth" onClick={() => setIsOpen(false)} className="block">
                      <Button className="w-full gap-2 text-sm">
                        <Ticket className="h-4 w-4" />
                        Sign In
                      </Button>
                    </Link>
                  )}
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>

      </div>
    </header>
  );
};

export default Header;
