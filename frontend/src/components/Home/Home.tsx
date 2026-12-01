// Node modules
import { useState } from "react";
import { useEffect } from "react";
import * as React from "react";
import Avatar from "@mui/material/Avatar";
import Stack from "@mui/material/Stack";
import Card from "@mui/material/Card";
import CardActions from "@mui/material/CardActions";
import CardContent from "@mui/material/CardContent";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";

const FireworkBurst = React.lazy(() => import("@/components/ui/firework-burst"));

// Types
type UserProfile = {
  firstName: string;
  lastName: string;
  email: string;
  photo: string | null;
};

function LogoutButton() {
  const [status, setStatus] = useState<"idle" | "pending" | "error">("idle");

  async function handleLogout() {
    setStatus("pending");

    try {
      const response = await fetch("http://localhost:4000/api/v1/auth/logout", {
        method: "POST",
        credentials: "include",
      });

      if (!response.ok) throw new Error("Logout failed");

      window.location.replace("/auth/login");
    } catch (error) {
      setStatus("error");
    }
  }

  return (
    <>
      <Button
        type="button"
        size="small"
        onClick={handleLogout}
        disabled={status === "pending"}
      >
        {status === "pending" ? "Logging out..." : "Log Out"}
      </Button>
      {status === "error" && (
        <Typography role="alert" color="error">
          Could not log out. Please try again.
        </Typography>
      )}
    </>
  );
}

const ProfileCard = ({ profile }: { profile: UserProfile }) => (
  <React.Fragment>
    <CardContent>
      <Typography gutterBottom sx={{ color: "text.secondary", fontSize: 14 }}>
        User
      </Typography>
      <Typography variant="h5" component="div">
        {profile.firstName}
      </Typography>
      <Typography sx={{ color: "text.secondary", mb: 1.5 }}>
        {profile.lastName}
      </Typography>
      <Typography variant="body2">{profile.email}</Typography>
    </CardContent>
    <CardActions>
      <Stack direction="row" spacing={2}>
        <Avatar
          alt={`${profile.firstName} ${profile.lastName}`}
          src={profile.photo ?? undefined}
          slotProps={{ img: { referrerPolicy: "no-referrer" } }}
        >
          {profile.firstName.charAt(0)}
        </Avatar>
      </Stack>
      <LogoutButton />
    </CardActions>
  </React.Fragment>
);

export default function Home() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadProfile() {
      try {
        const api = "http://localhost:4000/api/v1";
        const options: RequestInit = {
          credentials: "include",
          signal: controller.signal,
          cache: "no-store",
        };

        const getProfile = () => fetch(`${api}/me`, options);
        let response = await getProfile();

        if (response.status === 401) {
          const renewal = await fetch(`${api}/auth/refresh`, {
            ...options,
            method: "POST",
          });

          if (renewal.status === 204) {
            response = await getProfile();
          } else if (renewal.status !== 401) {
            throw new Error(
              `Could not renew your session ( HTTP ${renewal.status}).`,
            );
          }
        }

        if (controller.signal.aborted) return;

        if (response.status === 401) {
          window.location.replace("/auth/login");
          return;
        }

        if (!response.ok) throw new Error("Could not load your profile");

        const user: UserProfile | null = await response.json();
        if (!user) throw new Error("Your profile was not found.");

        setProfile(user);
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(
          err instanceof Error ? err.message : "Could not load your profile.",
        );
      }
    }

    void loadProfile();
    return () => controller.abort();
  }, []);

  return (
    <>
      {error && <Typography role="alert">{error}</Typography>}
      {!error && !profile && <Typography>Loading your profile...</Typography>}
      {!error && profile && (
        <main className="relative isolate grid min-h-dvh place-items-center bg-[#040409] px-5 py-8">
          <div className="absolute inset-0" aria-hidden="true">
            <React.Suspense fallback={null}>
              <FireworkBurst />
            </React.Suspense>
          </div>
          <Card
            variant="outlined"
            className="relative z-10 w-full max-w-sm"
            sx={{ borderRadius: 3, overflowWrap: "anywhere" }}
          >
            <ProfileCard profile={profile} />
          </Card>
        </main>
      )}
    </>
  );
}
