import { useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

export default function OAuthCallback() {
  const [params] = useSearchParams();
  const { exchangeOAuthCode } = useAuth();
  const navigate = useNavigate();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const code = params.get("code");
    if (!code) {
      navigate("/auth?oauth=failed", { replace: true });
      return;
    }
    window.history.replaceState(window.history.state, "", window.location.pathname);
    exchangeOAuthCode(code).then(
      () => navigate("/auth", { replace: true }),
      () => navigate("/auth?oauth=failed", { replace: true }),
    );
  }, [exchangeOAuthCode, navigate, params]);

  return <main className="container mx-auto px-4 py-12"><p role="status">Completing Google sign-in…</p></main>;
}
