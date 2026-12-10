import { useApp } from "../store";
import { useSearchParams } from "react-router-dom";
import ContributionResource from "../resource-upload/components/ContributionResource.jsx";
import "../resource-upload/resource-upload-theme.css";

export default function ResourceUpload() {
  const { user, contributions, saveContribution, say } = useApp();
  const [searchParams] = useSearchParams();
  const initialContribution = contributions.find(item => item.id === searchParams.get('edit'));
  const handleSave = (item) => {
    saveContribution(item);
    say(item.status === "Draft" ? "Draft saved to your contributions" : "Material submitted to the repository");
  };
  return <div className="resource-upload-page"><ContributionResource currentUser={user} onSaveContribution={handleSave} initialContribution={initialContribution} /></div>;
}
