// Splits a National Stock Number into its parts. The first four digits are
// the federal supply class, the next two the country that assigned it (its
// NATO codification bureau) and the last seven the item's serial number.
const bureaus: Record<string, string> = {
  "00": "United States",
  "01": "United States",
  "12": "Germany",
  "13": "Belgium",
  "14": "France",
  "15": "Italy",
  "17": "Netherlands",
  "20": "Canada",
  "21": "Canada",
  "22": "Denmark",
  "23": "Greece",
  "25": "Norway",
  "26": "Portugal",
  "27": "Turkey",
  "33": "Spain",
  "66": "Australia",
  "98": "New Zealand",
  "99": "United Kingdom",
};

// Accepts 13 digits with or without dashes or spaces.
export function parseNsn(input: string) {
  const digits = input.replace(/[\s-]/g, "");
  if (!/^\d{13}$/.test(digits)) return null;
  const fsc = digits.slice(0, 4);
  const ncb = digits.slice(4, 6);
  const serial = digits.slice(6);
  return {
    nsn: `${fsc}-${ncb}-${serial.slice(0, 3)}-${serial.slice(3)}`,
    fsc,
    group: fsc.slice(0, 2),
    ncb,
    niin: `${ncb}-${serial.slice(0, 3)}-${serial.slice(3)}`,
    country: bureaus[ncb] ?? null,
  };
}
