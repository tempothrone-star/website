import "./style.css";
import { initHero } from "./scene.js";
import { initReveal, initTilt, initStack, initPlayground } from "./ui.js";

const hero = document.querySelector("#hero");
const canvas = document.querySelector("#scene");

// If WebGL can't start, the hero keeps its CSS gradient background instead of an empty box.
try {
  if (!initHero(canvas)) hero.classList.add("no-webgl");
} catch (err) {
  console.warn("[ai-security] 3D hero unavailable", err);
  hero.classList.add("no-webgl");
}

initReveal();
initTilt();
initStack();
initPlayground();
