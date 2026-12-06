import ProjectLoginPage from "./ProjectLoginPage.jsx";

// Primary Health Care Medical login — Medical Admin, Doctor, Nurse,
// Pharmacist, Receptionist, Patient only. No self-registration.
export default function MedicalLoginPage() {
  return (
    <ProjectLoginPage
      scope="medical"
      title="Medical Login"
      subtitle="For Medical Admin, Doctors, Nurses, Pharmacists, Receptionists & Patients"
      accent="amber"
      showDonorRegister={false}
    />
  );
}
