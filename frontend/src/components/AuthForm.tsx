import { useState, type FormEvent } from "react";

export interface AuthFormValues {
  mode: "login" | "register";
  name?: string;
  email: string;
  password: string;
}

interface AuthFormProps {
  onSubmit: (values: AuthFormValues) => Promise<void>;
  initialMode?: "login" | "register";
}

export function AuthForm({ onSubmit, initialMode = "login" }: AuthFormProps) {
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const registering = mode === "register";

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await onSubmit({ mode, ...(registering ? { name: name.trim() } : {}), email: email.trim(), password });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const changeMode = (nextMode: "login" | "register") => {
    setMode(nextMode);
    setError("");
  };

  return (
    <section className="auth-card" aria-labelledby="auth-title">
      <div className="auth-card__brand">Gather<span>.</span></div>
      <p className="eyebrow">LIVE A LITTLE</p>
      <h1 id="auth-title">{registering ? "Make room for good times." : "Your next great night out."}</h1>
      <p className="auth-card__intro">
        {registering ? "Create an account to find your people and your next event." : "Sign in to discover events worth showing up for."}
      </p>
      <form className="form-stack" onSubmit={(event) => void submit(event)}>
        {registering && (
          <label className="field">
            <span>Full name</span>
            <input
              autoComplete="name"
              maxLength={80}
              minLength={2}
              onChange={(change) => setName(change.currentTarget.value)}
              required
              value={name}
            />
          </label>
        )}
        <label className="field">
          <span>Email</span>
          <input
            autoComplete="email"
            onChange={(change) => setEmail(change.currentTarget.value)}
            required
            type="email"
            value={email}
          />
        </label>
        <label className="field">
          <span>Password</span>
          <input
            autoComplete={registering ? "new-password" : "current-password"}
            minLength={registering ? 10 : 1}
            onChange={(change) => setPassword(change.currentTarget.value)}
            required
            type="password"
            value={password}
          />
        </label>
        {registering && <p className="field-hint">Use at least 10 characters.</p>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button button--primary button--full" disabled={submitting} type="submit">
          {submitting ? "Please wait…" : registering ? "Create account" : "Sign in"}
        </button>
      </form>
      <p className="auth-card__switch">
        {registering ? "Already have an account?" : "New to Gather?"}{" "}
        <button
          className="text-button"
          onClick={() => changeMode(registering ? "login" : "register")}
          type="button"
        >
          {registering ? "Sign in" : "Create an account"}
        </button>
      </p>
    </section>
  );
}
