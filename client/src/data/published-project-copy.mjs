// The browser build replaces this Node adapter with the same approved scalar fields.
import { readPublicProjectCopy } from "../../../scripts/public-project-copy.mjs";
export default readPublicProjectCopy(new URL("./projects.json", import.meta.url));
