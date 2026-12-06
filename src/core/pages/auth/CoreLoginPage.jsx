import ProjectLoginPage from "./ProjectLoginPage.jsx";

// Core login — Super Admin, Branch Admins and Donors only. The `scope=core`
// sent to the backend ensures this never falls back to the school login.
export default function CoreLoginPage() {
  return (
    <ProjectLoginPage
      scope="core"
      title="GBSKS Core Login"
      subtitle="For Super Admin, Branch Admins and Donors"
      accent="emerald"
      showDonorRegister
    />
  );
}
