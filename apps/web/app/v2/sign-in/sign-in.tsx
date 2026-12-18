"use client";

import Link from "next/link";
import { useRef, useState } from "react";

import { Icon } from "../ui";

export function SignIn() {
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("arjun@example.com");
  const [code, setCode] = useState(["", "", "", "", "", ""]);
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  const done = code.every((d) => d !== "");

  const type = (i: number, v: string) => {
    const d = v.replace(/\D/g, "").slice(-1);
    setCode((c) => c.map((x, j) => (j === i ? d : x)));
    if (d && i < 5) boxes.current[i + 1]?.focus();
  };

  if (step === "email") {
    return (
      <section role="dialog" aria-label="Sign in" className="y-modal">
        <div className="y-modal-art">
          <img src="/v2/login.webp" alt="" />
          <Link href="/v2" className="y-ibtn y-modal-close" aria-label="Close">
            <Icon name="x" size={18} stroke={2} />
          </Link>
        </div>
        <form
          className="y-modal-body"
          onSubmit={(e) => {
            e.preventDefault();
            setStep("code");
          }}
        >
          <div>
            <h1 className="y-h2 y-h2--800">Book in seconds</h1>
            <p className="y-muted">
              Sign in to hold a slot, pay and get your ticket. The same account works in the app.
            </p>
          </div>
          <button type="button" className="y-btn y-btn-outline y-btn-block">
            <svg width={20} height={20} viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z"
              />
              <path
                fill="#34A853"
                d="M12 22c2.7 0 5-.9 6.6-2.5l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z"
              />
              <path fill="#FBBC05" d="M6.4 13.9a6 6 0 0 1 0-3.8V7.5H3.1a10 10 0 0 0 0 9z" />
              <path
                fill="#EA4335"
                d="M12 6c1.5 0 2.8.5 3.8 1.5l2.8-2.8A10 10 0 0 0 3.1 7.5l3.3 2.6C7.2 7.8 9.4 6 12 6z"
              />
            </svg>
            Continue with Google
          </button>
          <div className="y-or">or</div>
          <label className="y-field">
            <span className="y-label">Email</span>
            <span className="y-input">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </span>
          </label>
          <button type="submit" className="y-btn y-btn-primary y-btn-block">
            Email me a code
          </button>
          <p className="y-muted y-xs y-center">
            By continuing you agree to the Terms and Privacy policy.
          </p>
        </form>
      </section>
    );
  }

  return (
    <section role="dialog" aria-label="Enter the code" className="y-modal y-modal-body">
      <button type="button" className="y-back y-plain" onClick={() => setStep("email")}>
        <Icon name="left" size={18} stroke={2} />
        Back
      </button>
      <div>
        <h1 className="y-h2 y-h2--800">Check your email</h1>
        <p className="y-muted">
          We sent a 6-digit code to <b className="y-ink">{email}</b>. It works for 10 minutes.
        </p>
      </div>
      <div className="y-otp">
        {code.map((d, i) => (
          <input
            key={i}
            ref={(el) => {
              boxes.current[i] = el;
            }}
            value={d}
            inputMode="numeric"
            aria-label={`Digit ${i + 1}`}
            autoFocus={i === 0}
            onChange={(e) => type(i, e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Backspace" && !d && i > 0) boxes.current[i - 1]?.focus();
            }}
          />
        ))}
      </div>
      <div className="y-row-between y-small">
        <span className="y-muted">
          Resend code in <b className="y-ink y-num">0:42</b>
        </span>
        <a href="https://mail.google.com" className="y-link">
          Open Gmail
        </a>
      </div>
      {done ? (
        <Link href="/v2/home" className="y-btn y-btn-primary y-btn-block">
          Continue
        </Link>
      ) : (
        <span className="y-btn y-btn-disabled y-btn-block">Enter all 6 digits</span>
      )}
    </section>
  );
}
