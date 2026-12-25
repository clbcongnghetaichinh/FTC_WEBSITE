// Settings for the "Welcome to FTC" intro shown when someone opens the site.
export const welcome = {
  enabled: true,
  title: "Welcome to FTC",
  subtitle: "Câu lạc bộ Công nghệ Tài chính – UEL",
  // How long the intro stays before it fades away, in milliseconds. Keep it short: visitors
  // can't use the page while it shows.
  durationMs: 1000,
  // "session": once per browser tab session; "always": on every full page load.
  showOnce: "session" as "session" | "always",
}

export const WELCOME_STORAGE_KEY = "ftc-welcome-seen"
