import "./style.css";
import { initPlayground } from "./ui.js";

// The Swarm engine is a classic script (public/swarm/swarm.js, unchanged from swarm-cursors).
// Loading it starts a rebuild of this page; running it again toggles it off, the same way
// the extension's toolbar icon does.
const SWARM_SRC = "/swarm/swarm.js";
const build = document.querySelector("#build");

build.addEventListener("click", () => {
  if (window.__swarmRebuild) {
    window.__swarmRebuild.toggle();
    return;
  }
  const s = document.createElement("script");
  s.src = SWARM_SRC;
  s.onerror = () => {
    build.textContent = "Swarm failed to load";
  };
  document.body.append(s);
});

initPlayground();
