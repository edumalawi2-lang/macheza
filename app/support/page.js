import ModulePage from "@/components/ModulePage";
import { sendSupport } from "@/app/module-actions";

export default function SupportPage() {
  return (
    <ModulePage active="/support" title="Support" description="Send a report to the MUDZI team.">
      <form className="auth-form" action={sendSupport}>
        <div className="field"><label htmlFor="category">Category</label><select id="category" name="category"><option>bug</option><option>account</option><option>suggestion</option><option>other</option></select></div>
        <div className="field"><label htmlFor="subject">Subject</label><input id="subject" name="subject" required /></div>
        <div className="field"><label htmlFor="details">Details</label><textarea id="details" name="details" rows="6" required /></div>
        <button className="btn" type="submit">Send report</button>
      </form>
    </ModulePage>
  );
}
