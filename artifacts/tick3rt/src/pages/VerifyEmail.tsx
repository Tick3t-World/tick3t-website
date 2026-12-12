import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api, useAuth } from "@/contexts/AuthContext";

export default function VerifyEmail() {
  const { user, isLoading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const token = new URLSearchParams(location.hash.slice(1)).get("token");
  const [pending, setPending] = useState(false);
  const [verified, setVerified] = useState(false);
  const [message, setMessage] = useState("");

  async function verify() {
    if (!token || pending) return;
    setPending(true);
    setMessage("");
    try {
      await api("/auth/verify-email", { token });
      navigate(location.pathname, { replace: true });
      setVerified(true);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Verification failed. Try again.");
    } finally {
      setPending(false);
    }
  }

  async function resend() {
    if (pending) return;
    setPending(true);
    setMessage("");
    try {
      await api("/auth/resend-verification", {});
      setMessage("Check your inbox for a new verification link.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not send a new link. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto max-w-lg px-4 py-12">
        <Card>
          <CardHeader><CardTitle>Verify your email</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {verified || (!token && user?.isVerified) ? (
              <>
                <p role="status">Your email address is verified.</p>
                <Button asChild><a href={user ? "/vault" : "/auth"}>Continue to Tick3t</a></Button>
              </>
            ) : (
              <>
                {token && <Button disabled={pending} onClick={() => void verify()}>Verify email</Button>}
                {!isLoading && (user && !user.isVerified ? (
                  <div className="space-y-2">
                    <p>Send a new link to {user.email}.</p>
                    <Button variant="outline" disabled={pending} onClick={() => void resend()}>Send a new link</Button>
                  </div>
                ) : !user && (
                  <Link className="block underline" to="/auth?verify=1">Sign in to request a new link</Link>
                ))}
                {message && <p role="status">{message}</p>}
              </>
            )}
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
