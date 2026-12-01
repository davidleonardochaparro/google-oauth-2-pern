// Node modules
import { useState } from "react";
import { useParams } from "react-router";
import { useSearchParams } from "react-router";

// Custom modules
import SignUp from "./Register/Register.tsx";

export default function Auth() {
  const { logRoute } = useParams<string>();

  const [searchParams] = useSearchParams();
  const googleCanceled =
    logRoute === "login" && searchParams.get("notice") === "google-canceled";

  const [firstName, setFirstName] = useState<string>("");
  const [lastName, setLastName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [photo, setPhoto] = useState<string>("");

  const apiGet = () => {
    window.location.assign("http://localhost:4000/api/v1/auth/google");
  };

  return (
    <>
      {googleCanceled && (
        <p role="status">Google sign-in was canceled. You can try again.</p>
      )}
      {logRoute === "login" ? (
        <SignUp
          firstName={firstName}
          setFirstName={setFirstName}
          lastName={lastName}
          setLastName={setLastName}
          email={email}
          setEmail={setEmail}
          photo={photo}
          setPhoto={setPhoto}
          apiGet={apiGet}
        />
      ) : (
        <h1>This will be the 404 page component</h1>
      )}
    </>
  );
}
