import "@cloudflare/kumo/styles/standalone";
import { useRef, useState } from "react";
import { InputGroup, Loader } from "@cloudflare/kumo";
import {
  MagnifyingGlassIcon,
  CheckCircleIcon,
  XCircleIcon,
  EyeIcon,
  EyeSlashIcon,
  LinkIcon,
  QuestionIcon,
  XIcon,
} from "@phosphor-icons/react";
function InputGroupDemo() {
  const [status, setStatus] = useState("success");
  const [value, setValue] = useState("kumo");
  const timerRef = useRef(null);
  const handleChange = (e) => {
    const next = e.target.value;
    setValue(next);
    if (timerRef.current) clearTimeout(timerRef.current);
    if (next.length > 0) {
      setStatus("loading");
      timerRef.current = setTimeout(() => setStatus("success"), 1500);
    } else {
      setStatus("idle");
    }
  };
  return (
    <div className="w-full max-w-2xs">
      <InputGroup>
        <InputGroup.Input maxLength={20} onChange={handleChange} value={value} />
        <InputGroup.Suffix>.workers.dev</InputGroup.Suffix>
        {status !== "idle" && (
          <InputGroup.Addon align="end">
            {status === "loading" ? <Loader /> : <CheckCircleIcon weight="duotone" className="text-kumo-success" />}
          </InputGroup.Addon>
        )}
      </InputGroup>
    </div>
  );
}
document.documentElement.dataset.mode = document.documentElement.classList.contains("dark") ? "dark" : "light";
export default InputGroupDemo;
