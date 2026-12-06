import ProjectLoginPage from "./ProjectLoginPage.jsx";

// PHCTP Training login — Training Admin, Trainer, Trainee only.
// No self-registration: project accounts are created by the Project Admin.
export default function TrainingLoginPage() {
  return (
    <ProjectLoginPage
      scope="training"
      title="PHCTP Training Login"
      subtitle="For Training Admin, Trainers and Trainees"
      accent="navy"
      showDonorRegister={false}
    />
  );
}
