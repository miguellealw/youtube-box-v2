import { auth, signIn } from "@/auth"
import Link from "next/link"
import type { Viewport } from "next"
import { Instrument_Serif } from "next/font/google"
import { Button, buttonVariants } from "@/components/ui/button"
import { LandingBackground } from "@/components/landing-background"
import { FolderOpen, Play, Eye, ArrowRight, Shield } from "lucide-react"

const headlineFont = Instrument_Serif({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
})

// The landing page is always dark, whatever the system theme is.
export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: "#060911",
}

// The intro plays in order: headline, logo, description typed out, then the
// button. Delays are in milliseconds from page load.
const HEADLINE_DELAY = 500
const LOGO_DELAY = 2200
const TYPING_DELAY = 3200
const TYPING_STEP = 12
const description =
  "Just the channels you chose, in feeds you set up yourself, with no recommendations to fall into."
const ACTIONS_DELAY = TYPING_DELAY + description.length * TYPING_STEP + 400

// Fills backwards only, so nothing stays applied afterwards and the button's
// backdrop blur keeps working.
const fadeIn =
  "animate-in fade-in fill-mode-backwards motion-reduce:animate-none"

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  )
}

function SignInForm({ size = "lg" }: { size?: "default" | "lg" }) {
  return (
    <form
      action={async () => {
        "use server"
        await signIn("google", { redirectTo: "/dashboard" })
      }}
    >
      <Button
        type="submit"
        size={size}
        className="gap-2.5 rounded-xl shadow-sm cursor-pointer"
      >
        <GoogleIcon className="size-[1.15rem]" />
        Sign in with Google
      </Button>
    </form>
  )
}

function DashboardLink() {
  return (
    <Link
      href="/dashboard"
      className={buttonVariants({
        variant: "ghost",
        size: "lg",
        className:
          "h-11 gap-2 rounded-xl border-white/20 bg-white/10 px-4 text-foreground shadow-lg shadow-black/30 inset-shadow-sm inset-shadow-white/10 backdrop-blur-xl backdrop-saturate-150 hover:bg-white/20 dark:hover:bg-white/20",
      })}
    >
      Go to dashboard
      <ArrowRight className="animate-nudge-right" />
    </Link>
  )
}

const features = [
  {
    icon: FolderOpen,
    title: "Feeds You Design",
    description:
      "Group your subscriptions into categories like Tech, Cooking, or Music, and open the one you're in the mood for.",
  },
  {
    icon: Play,
    title: "No Algorithm",
    description:
      "See videos from the channels you chose and nothing else. No recommendations pulling you somewhere new.",
  },
  {
    icon: Eye,
    title: "Know When You're Done",
    description:
      "Save videos for later and mark them as watched. Shorts stay separate, so they don't take over your feed.",
  },
]

const steps = [
  {
    number: "1",
    title: "Sign in",
    description:
      "Connect your Google account. We only read your subscriptions.",
  },
  {
    number: "2",
    title: "Create categories",
    description: "Group channels by topic, mood, or however you like.",
  },
  {
    number: "3",
    title: "Watch with intention",
    description:
      "Open a feed, pick what you came for, and get on with your day.",
  },
]

export default async function LandingPage() {
  const session = await auth()
  const signedIn = Boolean(session)

  return (
    <main className="landing dark relative flex flex-col min-h-screen overflow-hidden bg-background text-foreground">
      {/* Hero: the intro text over the full-screen gradient */}
      <section className="relative flex min-h-svh p-2 lg:min-h-[max(100svh,640px)]">
        <LandingBackground />
        <div className="relative flex w-full flex-col justify-end px-6 py-10 md:px-8 lg:w-[480px] lg:py-12 xl:w-[520px] xl:px-10">
          <div
            className={`${fadeIn} duration-[1400ms] ease-out`}
            style={{ animationDelay: `${LOGO_DELAY}ms` }}
          >
            <img src="/logo.svg" alt="" className="size-16" />
            <p className="mt-3 text-lg font-medium text-foreground/70">
              YouTube Box
            </p>
          </div>
          <h1
            className={`${headlineFont.className} ${fadeIn} duration-[2800ms] ease-in-out mt-2 text-5xl leading-none tracking-tight text-balance sm:text-6xl`}
            style={{ animationDelay: `${HEADLINE_DELAY}ms` }}
          >
            YouTube, without <em>the algorithm.</em>
          </h1>
          <p className="mt-5 max-w-sm text-base leading-relaxed text-foreground/75">
            <span className="sr-only">{description}</span>
            <span aria-hidden="true">
              {Array.from(description, (char, i) => (
                <span
                  key={i}
                  className={`${fadeIn} duration-[300ms] ease-out`}
                  style={{
                    animationDelay: `${TYPING_DELAY + i * TYPING_STEP}ms`,
                  }}
                >
                  {char}
                </span>
              ))}
            </span>
          </p>
          <div
            className={`${fadeIn} duration-[1000ms] ease-out`}
            style={{ animationDelay: `${ACTIONS_DELAY}ms` }}
          >
            <div className="mt-8 flex flex-wrap items-center gap-2">
              {signedIn ? <DashboardLink /> : <SignInForm />}
            </div>
            {!signedIn && (
              <p className="mt-6 flex items-center gap-1.5 text-xs text-foreground/70">
                <Shield className="size-3.5 shrink-0" />
                Read-only access. We never post or change your account.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="relative z-10 px-6 md:px-10 pt-16 md:pt-24 pb-20 md:pb-28">
        <div className="mx-auto max-w-4xl">
          <h2 className="text-2xl md:text-3xl font-semibold tracking-tight text-center mb-10">
            A calmer way to watch
          </h2>
          <div className="grid gap-6 md:grid-cols-3">
            {features.map((f) => (
              <div
                key={f.title}
                className="rounded-xl border border-border/60 bg-card/60 p-6 space-y-3 backdrop-blur-sm"
              >
                <div className="inline-flex items-center justify-center size-10 rounded-lg bg-primary/10 text-primary">
                  <f.icon className="size-5" />
                </div>
                <h3 className="font-semibold">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {f.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="relative z-10 px-6 md:px-10 pb-20 md:pb-28">
        <div className="mx-auto max-w-2xl">
          <h2 className="text-2xl md:text-3xl font-semibold tracking-tight text-center mb-10">
            Up and running in minutes
          </h2>
          <div className="space-y-6">
            {steps.map((step, i) => (
              <div key={step.number} className="flex gap-4 items-start">
                <div className="flex items-center justify-center size-8 shrink-0 rounded-full bg-primary text-primary-foreground text-sm font-semibold">
                  {step.number}
                </div>
                <div className="pt-0.5">
                  <h3 className="font-semibold">{step.title}</h3>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    {step.description}
                  </p>
                </div>
                {i < steps.length - 1 && (
                  <ArrowRight className="size-4 text-muted-foreground/40 shrink-0 mt-2 hidden md:block" />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      {!signedIn && (
        <section className="relative z-10 px-6 md:px-10 pb-24 md:pb-32">
          <div className="mx-auto max-w-md text-center space-y-5">
            <h2 className="text-2xl md:text-3xl font-semibold tracking-tight">
              Ready to watch on purpose?
            </h2>
            <p className="text-muted-foreground text-sm">
              Sign in with your Google account to get started. It only takes a
              few seconds.
            </p>
            <SignInForm />
          </div>
        </section>
      )}

      {/* Footer */}
      <footer className="relative z-10 mt-auto border-t border-border/60 px-6 py-6 md:px-10">
        <div className="mx-auto max-w-4xl flex items-center justify-between text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <img src="/logo.svg" alt="" className="size-4" />
            <span>YouTube Box</span>
          </div>
          <p>You choose what you watch.</p>
        </div>
      </footer>
    </main>
  )
}
