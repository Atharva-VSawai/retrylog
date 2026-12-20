import mongoose from "mongoose";
import { Check } from "./model.js";
const examples = [
  [
    "Checkout",
    "Applies coupon before payment",
    "Maya",
    "Investigating",
    "pprpfrpprrpr",
    "Check whether the totals update before the payment step.",
  ],
  ["Auth", "Restores session after refresh", "Dev", "Watching", "pppprppppprp"],
  [
    "Search",
    "Shows suggestions while typing",
    "Sara",
    "Investigating",
    "pprprppfrppf",
  ],
  ["Billing", "Downloads invoice as PDF", "", "Watching", "pppppppprppp"],
  [
    "Chat",
    "Reconnects after network loss",
    "Dev",
    "Investigating",
    "pprrfppppprr",
  ],
  ["Profile", "Saves a new avatar", "Maya", "Resolved", "prpppppppppp"],
  ["Orders", "Updates delivery address", "", "Watching", "ppppprpppprp"],
  ["Auth", "Expires an inactive session", "Sara", "Resolved", "frpppppppppp"],
];
export function fixtures() {
  const docs = [];

  for (let [suite, name, owner, status, results, note] of examples) {
    const key = JSON.stringify([suite.toLowerCase(), name.toLowerCase()]);
    const runs = [...results].map((r, i) => ({
      id: String(3841 + i),
      outcome: { p: "passed", r: "retried", f: "failed" }[r],
      at: new Date(Date.now() - (12 - i) * 3600000),
    }));

    docs.push({ key, suite, name, owner, status, runs, note });
  }
  return docs;
}
export async function seed() {
  await Check.init();
  for (const doc of fixtures())
    if (!(await Check.exists({ key: doc.key }))) await Check.create(doc);
}
if (import.meta.main) {
  await mongoose.connect(
    process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/retrylog",
  );
  try {
    await seed();
  } finally {
    await mongoose.disconnect();
  }
}
