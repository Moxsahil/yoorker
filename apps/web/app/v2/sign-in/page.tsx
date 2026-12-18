import { Nav } from "../nav";
import { Page } from "../ui";
import { SignIn } from "./sign-in";

export default function SignInPage() {
  return (
    <Page>
      <Nav guest />
      <div className="y-modal-stage">
        <div className="y-modal-backdrop" aria-hidden="true">
          <div className="y-wrap">
            <div className="y-backdrop-hero" />
          </div>
        </div>
        <SignIn />
      </div>
    </Page>
  );
}
