import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import RegistrationForm from "./RegistrationForm";

// Mock fetch
const mockFetch = vi.fn();
global.fetch = mockFetch;

function fillValidForm(user: ReturnType<typeof userEvent.setup>) {
  return async () => {
    await user.type(screen.getByLabelText(/full name/i), "Priya Sharma");
    await user.type(screen.getByLabelText(/email address/i), "priya@example.com");
    await user.type(screen.getByLabelText(/phone/i), "+1 555 123 4567");
    await user.type(screen.getByLabelText(/street address/i), "123 Main St");
    await user.type(screen.getByLabelText(/city/i), "Irving");
    await user.selectOptions(document.getElementById("state_province") as HTMLSelectElement, "Texas");
    await user.type(screen.getByLabelText(/postal code/i), "75038");

    await user.selectOptions(screen.getByLabelText(/registration type/i), "family");

    fireEvent.change(screen.getByLabelText(/arrival date/i), {
      target: { value: "2027-05-27" },
    });
    fireEvent.change(screen.getByLabelText(/departure date/i), {
      target: { value: "2027-05-31" },
    });
  };
}

describe("RegistrationForm — renders", () => {
  it("renders the form with accessible labels", () => {
    render(<RegistrationForm />);
    expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/phone/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/street address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/city/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/arrival date/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/departure date/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/number of attendees/i)).toBeInTheDocument();
  });

  it("consent checkbox is unchecked by default", () => {
    render(<RegistrationForm />);
    expect(screen.getByLabelText(/receive event updates by email/i)).not.toBeChecked();
  });

  it("transportation pickup field is hidden by default", () => {
    render(<RegistrationForm />);
    expect(screen.queryByLabelText(/pickup location/i)).not.toBeInTheDocument();
  });

  it("contains a privacy notice link", () => {
    render(<RegistrationForm />);
    expect(screen.getByText(/privacy notice/i)).toBeInTheDocument();
  });
});

describe("RegistrationForm — validation", () => {
  it("shows required-field errors when submitting empty form", async () => {
    const user = userEvent.setup();
    render(<RegistrationForm />);
    await user.click(screen.getByRole("button", { name: /submit registration/i }));

    await waitFor(() => {
      expect(screen.getByText(/full name is required/i)).toBeInTheDocument();
      expect(screen.getByText(/email is required/i)).toBeInTheDocument();
      expect(screen.getByText(/phone number is required/i)).toBeInTheDocument();
    });
  });

  it("shows email format error for invalid email", async () => {
    const user = userEvent.setup();
    render(<RegistrationForm />);
    await user.type(screen.getByLabelText(/email address/i), "bademail");
    fireEvent.blur(screen.getByLabelText(/email address/i));
    await waitFor(() => {
      expect(screen.getByText(/valid email address/i)).toBeInTheDocument();
    });
  });

  it("shows out-of-range error for arrival before May 26", async () => {
    render(<RegistrationForm />);
    fireEvent.change(screen.getByLabelText(/arrival date/i), {
      target: { value: "2027-05-25" },
    });
    fireEvent.blur(screen.getByLabelText(/arrival date/i));
    await waitFor(() => {
      expect(screen.getByText(/must be between/i)).toBeInTheDocument();
    });
  });

  it("shows error when departure is before arrival", async () => {
    render(<RegistrationForm />);
    fireEvent.change(screen.getByLabelText(/arrival date/i), {
      target: { value: "2027-05-29" },
    });
    fireEvent.change(screen.getByLabelText(/departure date/i), {
      target: { value: "2027-05-27" },
    });
    fireEvent.blur(screen.getByLabelText(/departure date/i));
    await waitFor(() => {
      expect(screen.getByText(/on or after the arrival/i)).toBeInTheDocument();
    });
  });
});

describe("RegistrationForm — transportation conditional", () => {
  it("shows pickup field when transportation checkbox is checked", async () => {
    const user = userEvent.setup();
    render(<RegistrationForm />);
    await user.click(screen.getByLabelText(/transportation needed/i));
    expect(screen.getByLabelText(/pickup location/i)).toBeInTheDocument();
  });

  it("hides pickup field when transportation is unchecked again", async () => {
    const user = userEvent.setup();
    render(<RegistrationForm />);
    const cb = screen.getByLabelText(/transportation needed/i);
    await user.click(cb);
    await user.click(cb);
    expect(screen.queryByLabelText(/pickup location/i)).not.toBeInTheDocument();
  });

  it("requires pickup details when transport is checked", async () => {
    const user = userEvent.setup();
    render(<RegistrationForm />);
    await user.click(screen.getByLabelText(/transportation needed/i));
    await user.click(screen.getByRole("button", { name: /submit registration/i }));
    await waitFor(() => {
      expect(screen.getByText(/pickup location or details/i)).toBeInTheDocument();
    });
  });
});

describe("RegistrationForm — submission", () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  it("shows success confirmation after successful submission", async () => {
    mockFetch.mockResolvedValue({ ok: true, status: 201, json: async () => ({ ok: true }) });
    const user = userEvent.setup();
    render(<RegistrationForm />);
    await fillValidForm(user)();
    await user.click(screen.getByRole("button", { name: /submit registration/i }));
    await waitFor(() => {
      expect(screen.getByText(/registration successful/i)).toBeInTheDocument();
    });
  });

  it("shows duplicate warning on 409 response", async () => {
    mockFetch.mockResolvedValue({ ok: false, status: 409 });
    const user = userEvent.setup();
    render(<RegistrationForm />);
    await fillValidForm(user)();
    await user.click(screen.getByRole("button", { name: /submit registration/i }));
    await waitFor(() => {
      expect(screen.getByText(/already registered/i)).toBeInTheDocument();
    });
  });

  it("shows error message on server failure", async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({ message: "Server error" }),
    });
    const user = userEvent.setup();
    render(<RegistrationForm />);
    await fillValidForm(user)();
    await user.click(screen.getByRole("button", { name: /submit registration/i }));
    await waitFor(() => {
      expect(screen.getByText(/submission failed/i)).toBeInTheDocument();
    });
  });

  it("shows network error on fetch rejection", async () => {
    mockFetch.mockRejectedValue(new Error("Network error"));
    const user = userEvent.setup();
    render(<RegistrationForm />);
    await fillValidForm(user)();
    await user.click(screen.getByRole("button", { name: /submit registration/i }));
    await waitFor(() => {
      expect(screen.getByText(/could not reach the server/i)).toBeInTheDocument();
    });
  });

  it("prevents duplicate submit (second click ignored while submitting)", async () => {
    // Keep fetch pending so the button stays in submitting state
    let resolveFetch!: (v: unknown) => void;
    mockFetch.mockReturnValue(new Promise((r) => { resolveFetch = r; }));
    const user = userEvent.setup();
    render(<RegistrationForm />);
    await fillValidForm(user)();

    const btn = screen.getByRole("button", { name: /submit registration/i });
    await user.click(btn);
    await user.click(btn);
    await user.click(btn);

    // fetch should have been called only once
    expect(mockFetch).toHaveBeenCalledTimes(1);

    // Resolve to avoid hanging
    resolveFetch({ ok: true, status: 201, json: async () => ({ ok: true }) });
  });
});

describe("RegistrationForm — consent defaults", () => {
  it("persists consent state when checked", async () => {
    const user = userEvent.setup();
    render(<RegistrationForm />);
    const emailCb = screen.getByLabelText(/receive event updates by email/i);
    await user.click(emailCb);
    expect(emailCb).toBeChecked();
  });

  it("email consent can be toggled on and off", async () => {
    const user = userEvent.setup();
    render(<RegistrationForm />);
    const emailCb = screen.getByLabelText(/receive event updates by email/i);
    await user.click(emailCb);
    expect(emailCb).toBeChecked();
    await user.click(emailCb);
    expect(emailCb).not.toBeChecked();
  });
});
