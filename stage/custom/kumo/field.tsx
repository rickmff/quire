import "@cloudflare/kumo/styles/standalone";
import { Field, Switch } from "@cloudflare/kumo";
function FieldSwitchDemo() {
  return (
    <Field label="Email notifications" description="Get an email when someone joins your team." controlFirst>
      <Switch name="emailNotifications" />
    </Field>
  );
}
document.documentElement.dataset.mode = document.documentElement.classList.contains("dark") ? "dark" : "light";
export default FieldSwitchDemo;
