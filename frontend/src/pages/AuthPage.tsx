import { useNavigate } from "react-router-dom";
import { AuthForm, type AuthFormValues } from "../components/AuthForm";
import { useAuth } from "../auth/AuthContext";

export function AuthPage({ mode = "login" }: { mode?: "login" | "register" }) {
  const { authenticate } = useAuth();
  const navigate = useNavigate();

  const submit = async (values: AuthFormValues) => {
    await authenticate(values);
    navigate("/events", { replace: true });
  };

  return (
    <main className="auth-page">
      <div className="auth-page__note">
        <p className="eyebrow">A LITTLE MORE LIFE, PLEASE</p>
        <p>Find something to look forward to.</p>
      </div>
      <AuthForm initialMode={mode} onSubmit={submit} />
      <p className="auth-page__footnote">Real plans. Real people. No endless scrolling.</p>
    </main>
  );
}
