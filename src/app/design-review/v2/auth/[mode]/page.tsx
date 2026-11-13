import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  SignInForm,
  SignUpForm,
  ForgotPasswordForm,
  ResetPasswordForm,
} from "@/features/auth/auth-forms";
import { V2_BASE_PATH } from "@/features/design-redesign-v2/prototype-data";
import styles from "@/features/design-redesign-v2/studio.module.css";

const titles = {
  "sign-in": "Sign in.",
  "sign-up": "Create an account.",
  "forgot-password": "Forgot password?",
  "reset-password": "A new password.",
};

export default async function AuthPage({ params }: { params: Promise<{ mode: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { mode } = await params;
  if (!Object.hasOwn(titles, mode)) notFound();
  return (
    <article className={styles.authPage}>
      <figure className={styles.authImage}>
        <Image
          src="/images/editorial-earth/bernardine-garden.jpg"
          alt="Trees and water at Bernardine Garden"
          fill
          priority
          sizes="(max-width:760px) 100vw, 50vw"
        />
        <figcaption>
          <span>Vilnius</span>
          <strong>
            Bernardine <br />
            Garden
          </strong>
          <span>Park walk</span>
        </figcaption>
      </figure>
      <section className={styles.authPanel} aria-labelledby="auth-title">
        <p>Account</p>
        <h1 id="auth-title">{titles[mode as keyof typeof titles]}</h1>
        {mode === "sign-in" ? (
          <SignInForm returnTo="/account/saved" />
        ) : mode === "sign-up" ? (
          <SignUpForm returnTo="/account/saved" />
        ) : mode === "forgot-password" ? (
          <>
            <p>We’ll email you a recovery link.</p>
            <ForgotPasswordForm />
          </>
        ) : (
          <ResetPasswordForm />
        )}
        <nav aria-label="Account options">
          {mode === "sign-in" ? (
            <>
              <Link href={`${V2_BASE_PATH}/auth/forgot-password`}>Forgot password?</Link>
              <Link href={`${V2_BASE_PATH}/auth/sign-up`}>Create account ↗</Link>
            </>
          ) : (
            <Link href={`${V2_BASE_PATH}/auth/sign-in`}>← Back to sign in</Link>
          )}
        </nav>
        <Link className={styles.authGuest} href={`${V2_BASE_PATH}/explore`}>
          Explore without an account ↗
        </Link>
      </section>
    </article>
  );
}
