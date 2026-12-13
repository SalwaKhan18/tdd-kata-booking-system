import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AuthForm } from "./AuthForm";

describe("AuthForm", () => {
  it("submits valid login credentials and reports authentication errors", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockRejectedValue(new Error("Invalid email or password"));
    render(<AuthForm onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText(/email/i), "alex@example.com");
    await user.type(screen.getByLabelText(/password/i), "a-strong-password");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({
      mode: "login",
      email: "alex@example.com",
      password: "a-strong-password",
    }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password");
  });

  it("supports registration with a name and a minimum-length password", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<AuthForm onSubmit={onSubmit} />);

    await user.click(screen.getByRole("button", { name: /create an account/i }));
    await user.type(screen.getByLabelText(/full name/i), "Alex Morgan");
    await user.type(screen.getByLabelText(/email/i), "alex@example.com");
    await user.type(screen.getByLabelText(/password/i), "a-strong-password");
    await user.click(screen.getByRole("button", { name: /create account/i }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({
      mode: "register",
      name: "Alex Morgan",
      email: "alex@example.com",
      password: "a-strong-password",
    }));
  });
});
