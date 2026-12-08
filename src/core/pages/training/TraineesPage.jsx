import { useState } from "react";
import { Printer } from "lucide-react";
import { Button } from "../../../components/ui/button";
import ResourceManager from "../../components/ResourceManager.jsx";
import { Modal } from "../../components/common.jsx";
import { TraineeIdCardPrint } from "../../components/PrintCards.jsx";
import { useOrgConfig } from "../../context/OrgConfigContext.jsx";
import { api } from "../../api/crud.js";

const STATUS = ["active", "completed", "dropped", "suspended"];
const GENDER = ["male", "female", "other"];

export default function TraineesPage() {
  const { org } = useOrgConfig();
  const [print, setPrint] = useState(null);

  return (
    <>
      <ResourceManager
        title="Trainees"
        subtitle="Admit and manage vocational trainees"
        itemLabel="trainee"
        createLabel="Admit trainee"
        searchPlaceholder="Search by name, trainee no or phone…"
        resource={api.training.trainees}
        filters={[
          { name: "status", label: "All statuses", options: STATUS },
        ]}
        defaults={{ status: "active", isActive: true }}
        fields={[
          { name: "traineeNo", label: "Trainee no", col: true, placeholder: "Auto if blank" },
          { name: "name", label: "Full name", required: true, col: true },
          { name: "fatherName", label: "Father's name" },
          { name: "motherName", label: "Mother's name" },
          { name: "guardianPhone", label: "Guardian phone", col: true },
          { name: "phone", label: "Phone" },
          { name: "dob", label: "Date of birth", type: "date" },
          { name: "gender", label: "Gender", type: "select", options: GENDER, col: true },
          { name: "admittedAt", label: "Admission date", type: "date" },
          { name: "status", label: "Status", type: "select", options: STATUS, col: true },
          { name: "photo", label: "Photo", type: "image", col: true },
          { name: "isActive", label: "Active", type: "boolean", col: true, tableLabel: "Enabled" },
          { name: "address", label: "Address", type: "textarea", span: "full" },
        ]}
        extraActions={(row) => (
          <Button variant="ghost" size="icon" title="Print ID card" onClick={() => setPrint(row)}>
            <Printer className="h-4 w-4" />
          </Button>
        )}
      />

      <Modal
        open={!!print}
        onClose={() => setPrint(null)}
        title="Trainee ID card"
        description="Use the Print button to print the trainee ID card."
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setPrint(null)}>Close</Button>
            <Button onClick={() => window.print()}><Printer className="h-4 w-4" /> Print</Button>
          </>
        }
      >
        <div className="overflow-visible">
          <TraineeIdCardPrint trainee={print} org={org} />
        </div>
      </Modal>
    </>
  );
}
