import { test } from "node:test";
import assert from "node:assert/strict";
import { readDetails, solicitationKey } from "../lib/solicitation";

// Text as pdfText() returns it from SPE7L3-27-T-1613 (DLA Weapons Support,
// automated layout), trimmed to the parts the reader uses.
const automated = `SPE7L3-27-T-1613 2. DATE ISSUED
2026 OCT 30 3. REQUISITION/PURCHASE REQUEST NO.
7018924080 RATING
DO-C9 DLA WEAPONS SUPPORT
LAND SUPPLIER OPNS VEHICLE SPT
PO BOX 3990
Name: Jane Example Buyer Code:XXXX00X Tel: 555-555-0101 Fax: 555-555-0102
Email: jane.example@example.com 6. DELIVER BY   (Date)
NORTH AMERICAN   INDUSTRY   CLASSIFICATION   SYSTEM 339991
CRITICAL APPLICATION ITEM
IAW BASIC SPEC NR MIL-PRF-900F NOT 2
IAW REFERENCE STD NR MIL-STD-129R(3)
RS020: Shelf-life requirement RS001 for a TYPE I (CODE Q) item with a
shelf life of 36 months (non-extendable) applies to this item.
SURFACE ROUGHNESS PER ASME B46.1 IN LIEU OF MIL-STD-10.
IAW REFERENCE DRAWING NR 76823 10Y201
REVISION NR AG DTD 09/27/1985
IAW REFERENCE DRAWING NR 76823 STF0205
REVISION NR DTD 01/01/1990
NSN/MATERIAL:5330013912887
ITEM DESCRIPTION
RUBBER STRIP
CLIN PR PRLI UI QUANTITY UNIT PRICE TOTAL PRICE .
0001 7018924080 0001 FT 300.000 NSN/MATERIAL:5330013912887
DELIVERY (IN DAYS):0005
DELIVER FOB: ORIGIN
INSPECTION POINT: DESTINATION
PKGING DATA - MIL-STD-2073-1E
PARCEL POST ADDRESS:
N36128
SWRMC MAC-MO
3755 BRINSER ST STE 1
SAN DIEGO CA 92136-5299
US
Original Required Delivery Date:10/28/2026
`;

// SPE1C1-27-Q-0124 (DLA Troop Support, manual layout).
const manual = `DO-C9
RATING
DLA TROOP SUPPORT
C AND T SUPPLY CHAIN
Buyer: JOHN SAMPLE XXX0000 Tel: 5555550103
Email: JOHN.SAMPLE@EXAMPLE.COM
ITEM NO. SUPPLIES/SERVICES QUANTITY UNIT UNIT PRICE AMOUNT .
0001 8345-00-926-9217 702.000 EA $ ________________ $ ________________
FLAG,SIGNAL
INSPECTION POINT: DESTINATION
FOB: DESTINATION DELIVERY DATE: 90 DAYS ADO
FREIGHT SHIPPING ADDRESS:
UY8615
ARIZONA INDUSTRIES FOR THE BLIND
515 N 51ST AVENUE NUMBER 130 DOCK 1
PHOENIX AZ 85043
US
ITEM PR PRLI PR PRLI Material Need Ship Date .
0001 7017946770 0001 N/A N/A N/A 01/19/2027
E08 FIRST ARTICLE TESTING REQUIREMENTS (MAR 2025)
`;

test("reads the automated Weapons Support layout", () => {
  const d = readDetails(automated);
  assert.equal(d.buyer, "Jane Example");
  assert.equal(d.buyerCode, "XXXX00X");
  assert.equal(d.email, "jane.example@example.com");
  assert.equal(d.phone, "555-555-0101");
  assert.equal(d.office, "DLA WEAPONS SUPPORT");
  assert.equal(d.priority, "DO-C9");
  assert.equal(d.naics, "339991");
  assert.deepEqual(d.lines, [{ clin: "0001", unit: "FT", quantity: 300, nsn: "5330013912887" }]);
  assert.equal(d.deliveryDays, 5);
  assert.equal(d.fob, "ORIGIN");
  assert.equal(d.inspection, "DESTINATION");
  assert.deepEqual(d.shipTo, { city: "SAN DIEGO", state: "CA", zip: "92136" });
  assert.equal(d.requiredBy, "2026-10-28");
  assert.equal(d.critical, true);
  assert.equal(d.firstArticle, false);
  assert.equal(d.shelfLifeMonths, 36);
  assert.equal(d.packaging, "MIL-STD-2073-1E");
  // Marking standards are on every item and are left out, and so is a
  // standard the PDF only names as replaced ("IN LIEU OF").
  assert.deepEqual(d.specs, ["MIL-PRF-900F"]);
  assert.equal(d.description, "RUBBER STRIP");
  assert.deepEqual(d.drawings, [
    { cage: "76823", number: "10Y201", revision: "AG" },
    { cage: "76823", number: "STF0205", revision: "" },
  ]);
});

test("reads the manual Troop Support layout", () => {
  const d = readDetails(manual);
  assert.equal(d.buyer, "JOHN SAMPLE");
  assert.equal(d.buyerCode, "XXX0000");
  assert.equal(d.email, "john.sample@example.com");
  assert.equal(d.office, "DLA TROOP SUPPORT");
  assert.deepEqual(d.lines, [{ clin: "0001", unit: "EA", quantity: 702, nsn: "8345009269217" }]);
  assert.equal(d.deliveryDays, 90);
  assert.equal(d.fob, "DESTINATION");
  assert.deepEqual(d.shipTo, { city: "PHOENIX", state: "AZ", zip: "85043" });
  assert.equal(d.requiredBy, "2027-01-19");
  assert.equal(d.firstArticle, true);
  assert.equal(d.description, "FLAG,SIGNAL");
});

test("the NSN can follow a page break after the line item", () => {
  const d = readDetails(`0001 7018765985 0001 LB 1.000
CONTINUATION SHEET PAGE 8 OF 19 PAGES SECTION B PR: 7018765985 PRLI: 0001 CONT'D NSN/MATERIAL:5315014436573
`);
  assert.deepEqual(d.lines, [{ clin: "0001", unit: "LB", quantity: 1, nsn: "5315014436573" }]);
});

test("solicitation keys drop dashes and the Attachments label", () => {
  assert.equal(solicitationKey("SPE7M1-27-Q-0130--»Attachments"), "SPE7M127Q0130");
  assert.equal(solicitationKey("SPE7L3-27-T-1613"), "SPE7L327T1613");
});
