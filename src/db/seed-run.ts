import { seed } from "./seed";
import { db } from "./index";

seed(db, { log: true })
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
