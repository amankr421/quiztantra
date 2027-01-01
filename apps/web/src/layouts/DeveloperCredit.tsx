import { Mail } from "lucide-react";

const profiles = [
  [
    "GitHub",
    "https://github.com/amankr421",
    <path
      key="github"
      d="M12 1a11 11 0 0 0-3.48 21.44c.55.1.75-.24.75-.53v-2.05c-3.06.66-3.7-1.3-3.7-1.3-.5-1.27-1.22-1.61-1.22-1.61-1-.69.08-.68.08-.68 1.11.08 1.69 1.14 1.69 1.14.98 1.69 2.58 1.2 3.21.92.1-.71.39-1.2.7-1.47-2.44-.28-5.01-1.22-5.01-5.44 0-1.2.43-2.18 1.13-2.95-.11-.28-.49-1.4.11-2.91 0 0 .92-.3 3.02 1.12a10.5 10.5 0 0 1 5.5 0c2.1-1.42 3.02-1.12 3.02-1.12.6 1.51.22 2.63.11 2.91.7.77 1.13 1.75 1.13 2.95 0 4.23-2.58 5.16-5.03 5.43.4.34.75 1.01.75 2.04v3.02c0 .3.2.64.76.53A11 11 0 0 0 12 1Z"
    />,
  ],
  [
    "LinkedIn",
    "https://www.linkedin.com/in/aman-kumar-216bbb255/",
    <path
      key="linkedin"
      fillRule="evenodd"
      d="M4 2h16q2 0 2 2v16q0 2-2 2H4q-2 0-2-2V4q0-2 2-2Zm2.6 2.75a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 1 0 0-3.6ZM5 9.6V19h3.2V9.6Zm5 0V19h3.1v-5.1c0-2.4 3.3-2.6 3.3 0V19h3.1v-5.8c0-4.5-4.7-4.9-6.5-2.4V9.6Z"
    />,
  ],
  [
    "Instagram",
    "https://www.instagram.com/mr_aman421/",
    <g key="instagram">
      <g fill="none" stroke="currentColor" strokeWidth="2.2">
        <rect x="2.6" y="2.6" width="18.8" height="18.8" rx="5.4" />
        <circle cx="12" cy="12" r="4.4" />
      </g>
      <circle cx="17.7" cy="6.5" r="1.25" />
    </g>,
  ],
] as const;

export function DeveloperCredit() {
  return (
    <div className="developer-credit">
      <span>Developed &amp; Maintained by Aman Kumar</span>
      <div className="developer-links">
        {profiles.map(([label, href, icon]) => (
          <a
            key={label}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={"Aman Kumar on " + label + " (opens in a new tab)"}
          >
            <svg
              width="19"
              height="19"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              {icon}
            </svg>
          </a>
        ))}
        <a href="mailto:aman06052004@gmail.com" aria-label="Email Aman Kumar">
          <Mail size={19} aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
