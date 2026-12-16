import A4 from "./data/catalogue/maalsi-a4-2026.json";
import A5 from "./data/catalogue/maalsi-a5-2027.json";
import a4 from "./data/programs/maalsi-a4-2026.json";
import a5 from "./data/programs/maalsi-a5-2027.json";
import { mountApp } from "./views/app.js";
mountApp([{ ...a4, data:A4 }, { ...a5, data:A5 }]);
