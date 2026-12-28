import "@cloudflare/kumo/styles/standalone";
import { Loader } from "@cloudflare/kumo";
function LoaderBasicDemo() {
  return <Loader />;
}
document.documentElement.dataset.mode = document.documentElement.classList.contains("dark") ? "dark" : "light";
export default LoaderBasicDemo;
