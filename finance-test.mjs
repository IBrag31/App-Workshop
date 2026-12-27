import { finance, validate, balance, schema, parseMoney } from "./src/model.ts";
import assert from "node:assert/strict";
assert.equal(parseMoney("0,29"), 29);
assert.throws(() => parseMoney("2.514"));
const d = schema.parse({
  type: "Test",
  id: "f",
  status: "Acquisition envisagée",
  purchase: 1000,
  estimate: 1900,
  minutes: 120,
  expenses: [{ category: "Transport", amount: 200, forecast: true }],
});
assert.equal(finance(d).capital, 0);
assert.equal(finance(d).potential, 700);
d.status = "Acquis";
d.acquired = "2026-03-01";
assert.equal(finance(d).capital, 1000);
assert.equal(finance(d).hour, 350);
assert.equal(balance([d], "2026-03").expenses, 1000);
d.sale = 1200;
assert.throws(() => validate(d));
d.status = "Vendu";
d.sold = "2026-05-01";
assert.equal(balance([d], "2026-03").sales, 0);
assert.equal(balance([d], "2026-05").profit, 200);
assert.equal(finance(d).hour, 100);
d.previous = d.status;
d.status = "Archivé";
assert.equal(finance(d).capital, 0);
assert.equal(balance([d]).sales, 1200);
d.sold = null;
assert.equal(balance([d], "2026-05").sales, 0);
assert.equal(balance([d]).roi, 20);
d.expenses[0].forecast = false;
assert.equal(finance(d).actual, 0);
console.log("Finances OK");
