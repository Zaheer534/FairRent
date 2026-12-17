# FairRent — Phase 0 Currency and Area-Unit Options Paper

**Status:** All recommendations Q1–Q17 were approved by the user on 17 December 2026, with ft² as the default area unit for the regions US, IN, PK and BD (m² everywhere else). The approved rules are recorded in `PHASE0_DECISIONS.md` ("Approved currency and area-unit behaviour"); this paper is kept as the record of the options considered. The rest of the text below is unchanged from the version prepared for review.

**Prepared:** 17 December 2026, against commit `a4cc84f`.

**Purpose:** Prepare the Phase 0 plan item "Approve currency and area-unit behaviour" (`IMPLEMENTATION_PLAN.md` §2), which is the remaining blocker for FR-103, and the two formatting questions that OD-09 left open (display digits and fallback output).

## 1. How to read this paper

- **Approved** means recorded as approved in `PHASE0_DECISIONS.md` (D-001 to D-017, the confirmed calculation constraints, and resolved OD-03, OD-04, OD-05, OD-07, OD-08 and OD-09). This paper does not change any of them.
- **Documented, awaiting approval** means the text already exists in the specifications but falls under the unapproved Phase 0 item "Approve currency and area-unit behaviour".
- **Open** means no document specifies it.
- **Q1–Q17** label the questions in this paper only. They are not new D- or OD- identifiers.
- Runtime measurements in §3 were taken with Node 24.18.0 (ICU 78.3). Hermes, the app's JavaScript engine, was **not** tested; its output must be verified on devices.

## 2. Baseline

### 2.1 Approved (unchanged by this paper)

| Item | Approved value | Source |
|---|---|---|
| Currency | Multiple currencies; no exchange-rate conversion | D-012 |
| Money | Integer minor units | `PHASE0_DECISIONS.md` confirmed constraints |
| Area | Integer thousandths of the selected area unit | `PHASE0_DECISIONS.md` confirmed constraints |
| Result types | Money amounts are `number`; score and allocation intermediates are `bigint` | OD-05 |
| Limits | 20 rooms, 8 occupants per room, 60-code-point names; no area maximum introduced by OD-08 | OD-08 |
| Formatting | Domain-owned in `src/domain/money/`; ISO 4217 code label; device locale passed in; exact decimal conversion; decimal places from FairRent's exponent; tested fallback; `AppMoneyText` receives a formatted string; JSON export unaffected | OD-09 |
| Algorithm version 1 | Includes area precision of 0.001 area units | `CALCULATION_RULES.md` §11 |

### 2.2 Documented, awaiting approval

| Item | Current text | Source |
|---|---|---|
| Curated currencies | "including PKR, INR, USD, GBP, EUR, AED, SAR, CAD, AUD, and BDT"; data-driven list | `PRD.md` §7 |
| Exponent | Supported values 0–3; stored with each calculation; "validated against currency metadata" | `CALCULATION_RULES.md` §2; `DATABASE_SCHEMA.md` |
| Parsing | Parse decimal strings into minor units using currency precision; reject excess fractional digits | `CALCULATION_RULES.md` §9 |
| Rent range | Positive and representable as a safe integer; SQLite `CHECK (total_rent_minor BETWEEN 1 AND 9007199254740991)` | `CALCULATION_RULES.md` §8; `DATABASE_SCHEMA.md` §3 |
| Area units | `m2` or `ft2`; one unit per calculation | `CALCULATION_RULES.md` §2; `DATABASE_SCHEMA.md`; `PRD.md` §6 |
| Area precision | At most three decimal places; reject excess rather than round | `CALCULATION_RULES.md` §2 |
| Area range | SQLite `CHECK (area_milliunits BETWEEN 1 AND 9007199254740991)` | `DATABASE_SCHEMA.md` §3 |
| Settings | Default currency for new calculations; default area unit | `SCREEN_SPECIFICATIONS.md` §3.10; `DATABASE_SCHEMA.md` `app_settings` |
| Pickers | Currency picker and area-unit picker on Rent details | `SCREEN_SPECIFICATIONS.md` §3.2 |
| Unit visibility | Display the area unit on every room form | `PRD.md` §10 |

### 2.3 Open (not specified anywhere)

- Decimal separator, grouping separators, and digit scripts accepted in amount and area input.
- A practical maximum rent.
- The initial default currency and default area unit before the user sets them in Settings.
- What happens when the currency or area unit changes after values have been entered.
- What happens to saved records if a currency's exponent changes or a currency is removed from the list.
- How area values are displayed, and where area formatting lives.
- Whether displayed amounts always use digits 0–9 (OD-09 follow-up).
- The exact fallback formatter output, including zero and negative values (OD-09 follow-up).
- The app's UI language (relevant to currency names). This paper does not decide it.

## 3. Measured runtime behaviour (facts)

Measured with `Intl.NumberFormat` in Node 24.18.0 / ICU 78.3. Hermes may differ.

| Observation | Result |
|---|---|
| Default ICU decimal places | PKR 0 (ISO 4217: 2); IQD 0 (ISO 4217: 3); JPY 0; KWD, BHD, OMR 3; the other curated currencies 2 |
| Code placement varies by locale | `en-US` "PKR 60,000.00"; `de-DE` "60.000,00 PKR"; `fr-FR` "60 000,00 PKR"; `en-IN` "PKR 60,00,000.00" |
| Locale digits | `ar-SA` default "٦٠٬٠٠٠٫٠٠ PKR"; with `numberingSystem: 'latn'` "60,000.00 PKR"; `bn-BD` with `latn` "60,000.00 BDT" |
| Invisible characters | U+00A0 (no-break space) between code and number in every tested locale; U+202F (narrow no-break space) as the `fr-FR` group separator; U+200F (right-to-left mark) at the start in `ar-SA` |
| Unknown codes | `XYZ` formats as "XYZ 1.00" without error, so `Intl` does not validate codes; FairRent's metadata must |
| Safe-integer bound | 999,999,999,999,999 is within `Number.MAX_SAFE_INTEGER` (9,007,199,254,740,991); 9,999,999,999,999,999 is not |
| Floating-point conversion | `120 * 0.09290304` evaluates to `11.148364800000001`, so unit conversion is not exact in floating point |

Also relevant, but **not verified in this project**: React Native's `decimal-pad` keyboard on iOS shows the device locale's decimal separator (a comma in many European locales), and Android keyboards vary by keyboard app. Some locales may also enter non-Latin digits. Both must be checked on devices during the first Phase 2 form task (FR-202).

## 4. Currency support

### Q1 — Curated MVP currency list

| Code | Currency | ISO 4217 exponent | In `PRD.md` §7 | ICU default decimal places |
|---|---|---|---|---|
| PKR | Pakistani rupee | 2 | Yes | **0 (differs)** |
| INR | Indian rupee | 2 | Yes | 2 |
| USD | US dollar | 2 | Yes | 2 |
| GBP | Pound sterling | 2 | Yes | 2 |
| EUR | Euro | 2 | Yes | 2 |
| AED | UAE dirham | 2 | Yes | 2 |
| SAR | Saudi riyal | 2 | Yes | 2 |
| CAD | Canadian dollar | 2 | Yes | 2 |
| AUD | Australian dollar | 2 | Yes | 2 |
| BDT | Bangladeshi taka | 2 | Yes | 2 |
| JPY | Japanese yen | 0 | Example only ("if later added") | 0 |
| KWD | Kuwaiti dinar | 3 | No | 3 |
| BHD | Bahraini dinar | 3 | No | 3 |
| OMR | Omani rial | 3 | No | 3 |

What the exponent means:
- **0** — no minor unit is used: amounts are whole units (JPY 1,235).
- **2** — hundredths: the most common case (USD 1,234.50).
- **3** — thousandths: for example, 1 KWD = 1,000 fils (KWD 1,234.500).

The engine already supports exponents 0–3 (`CALCULATION_RULES.md` §2). The question is only which currencies users can pick.

| Option | Advantages | Disadvantages | Complexity |
|---|---|---|---|
| **A.** The 10 PRD currencies only | Smallest list; matches the documents exactly | All 10 have exponent 2, so the 0- and 3-digit paths are never reachable by users and bugs there stay hidden; Gulf users outside the UAE and Saudi Arabia are not served | Lowest |
| **B.** The 10 PRD currencies plus KWD, BHD, OMR (3) and JPY (0) — 14 in total | Every exponent class is reachable in real screens and end-to-end tests; extends the Gulf coverage that AED and SAR already imply | JPY has no audience signal in the documents; it is included mainly to exercise exponent 0. Four more entries to name and test | Low |
| **C.** All active ISO 4217 currencies | No user excluded | Long picker; more ICU disagreements of the PKR/IQD kind; much more testing; contradicts "curated" | High |

**Recommendation: B.** It keeps the list curated while making every supported exponent real. If you prefer audience fit over coverage, use B without JPY and keep exponent-0 coverage in unit tests.

Compatibility notes (facts and their consequences):
- ICU's PKR default (0 places) contradicts ISO 4217 and the PRD's example (2). OD-09 already requires FairRent's exponent to win.
- `Intl` accepts any three-letter code (§3), so the curated metadata is the only validation.
- Currency names should come from FairRent's own metadata (English names). `Intl.DisplayNames` support in Hermes is unverified, and the app's UI language is open.

### Q2 — Maximum rent

Facts: algorithm version 1 already rejects amounts that are not safe integers, OD-05's BigInt arithmetic keeps allocation exact for any valid amount, and OD-09's exact decimal conversion keeps display exact. **No technical reason requires a lower limit.** A limit stated in minor units, however, means a different visible maximum for each exponent (9,007,199,254,740,991 JPY but 9,007,199,254,740.991 KWD).

| Option | Advantages | Disadvantages | Complexity |
|---|---|---|---|
| **A.** No product maximum; reject only above the safe-integer bound | Fewest rules | The error appears at an odd, currency-dependent value; the input field has no natural length | Lowest |
| **B.** At most 12 digits before the decimal point, for every currency | One currency-independent rule; 12 is the largest digit count that always fits (999,999,999,999.999 KWD = 999,999,999,999,999 minor units, within the safe-integer bound; 13 digits with exponent 3 do not); gives the field a predictable maximum length; no database change | Still far above any real rent, so it does not catch typos | Low |
| **C.** Realistic caps per currency (for example USD 1,000,000) | Catches accidental extra zeros | Arbitrary per market; needs maintenance; could block legitimate cases such as annual rent on large properties | Medium |

**Recommendation: B.** It is a product choice that restates the existing safe-integer limit as a rule users can understand. Typo protection is better handled by showing the interpreted amount while typing (§5, Q7).

### Q3 — Saved records when currency metadata changes

ISO 4217 minor units can be amended, and a future app version could drop a currency from the curated list. Each calculation stores its own code and exponent, but `DATABASE_SCHEMA.md` says the exponent is "validated against currency metadata", which would fail for such records.

| Option | Advantages | Disadvantages |
|---|---|---|
| **A.** A saved calculation's stored code and exponent stay authoritative for viewing, export and unrelated edits, like OD-04's feature-list copy; current metadata applies to new calculations, to currency changes, and to imports | Old records never break; consistent with OD-04 and OD-08's lowered-limit rules | Needs one clarifying sentence in `DATABASE_SCHEMA.md` and `CALCULATION_RULES.md` |
| **B.** Always validate against current metadata | Simplest rule | A metadata change makes existing records invalid or unreadable |

**Recommendation: A.** Imports of a removed currency or a mismatched exponent are rejected, consistent with "older app versions may reject imports" in OD-08.

## 5. Monetary input rules

### Q4 — Decimal separator

| Option | Advantages | Disadvantages | Complexity |
|---|---|---|---|
| **A.** Point only | Simplest; locale-independent | If an iOS decimal pad shows a comma (to verify), users in those locales cannot enter decimals at all | Lowest |
| **B.** Point or comma, at most one separator in total; the single separator is always decimal | Works with any keyboard; the domain parser needs no locale, so it is deterministic and easy to test | "1,234" means 1.234, not 1,234. For exponent-2 currencies that is rejected as excess precision (safe), but for exponent-3 currencies and for area (3 decimals) it is accepted as 1.234 | Low |
| **C.** Only the device locale's separator | Matches local conventions | Parser depends on locale; an Android keyboard showing only a point in a comma locale (to verify) would block decimals; tests per locale | Medium |

**Recommendation: B**, with the interpreted value shown live under the field (for example "= KWD 1.234") so the 3-decimal ambiguity is visible before the user continues.

### Q5 — Grouping (thousands) separators

| Option | Advantages | Disadvantages |
|---|---|---|
| **A.** Reject all grouping: comma or point used as a group, spaces, apostrophes, U+00A0, U+202F, U+066C | Unambiguous together with Q4-B; one clear error message | A pasted "60,000.00" is rejected (with a clear message) |
| **B.** Accept locale grouping | Accepts pasted formatted numbers | Conflicts with Q4-B: a comma could be grouping or decimal |

**Recommendation: A**, with the message "Enter the amount without thousands separators". Under Q4-B, "60,000.00" has two separators and is rejected with that message.

### Q6 — Input digits

| Option | Advantages | Disadvantages | Complexity |
|---|---|---|---|
| **A.** ASCII 0–9 only | Simplest | If a keyboard enters Arabic-Indic, Bengali or Devanagari digits (to verify), input fails | Lowest |
| **B.** Accept 0–9 and convert Arabic-Indic (U+0660–U+0669), Extended Arabic-Indic (U+06F0–U+06F9), Devanagari (U+0966–U+096F) and Bengali (U+09E6–U+09EF) digits to 0–9; accept the Arabic decimal separator U+066B as a decimal separator | Fits the target markets (SAR/AED, PKR, INR, BDT); input succeeds whatever the keyboard shows | A small mapping table and its tests | Low |

**Recommendation: B.** Display still uses 0–9 if Q16-A is approved.

### Q7 — Other input rules (recommended set)

| Input | Recommended handling |
|---|---|
| Leading/trailing whitespace (including U+00A0) | Trimmed; internal whitespace rejected |
| Empty | "Required" error |
| `+`, `-`, exponent notation (`1e3`), currency symbols or codes, letters | Rejected |
| Leading zeros (`0050`) | Accepted; value 50 |
| Leading separator (`.5`) | Accepted as 0.5 when the exponent is at least 1 |
| Trailing separator (`5.`) | Accepted as 5 when the exponent is at least 1 |
| Any separator with exponent 0 (JPY) | Rejected: "JPY amounts have no decimal places" |
| More fraction digits than the exponent | Rejected, naming the allowed number of places (already documented: no silent rounding) |
| Fewer fraction digits (`1.5` USD) | Accepted; 150 minor units |
| Zero | Rejected for rent (rent must be positive) |
| More than 12 digits before the separator | Rejected (Q2-B) |

The parser is a pure domain function returning integer minor units or a domain error, using string arithmetic only, with no floating point. Show the interpreted value live (Q4).

## 6. Currency defaults

### Q8 — Initial default currency (before the user sets one in Settings)

| Option | Advantages | Disadvantages | Complexity |
|---|---|---|---|
| **A.** Fixed (for example USD or PKR) | Simple and deterministic | Silently wrong for most users outside that market | Lowest |
| **B.** From the device region (the region subtag of the runtime's default locale, for example `en-PK` → PK → PKR) when that currency is in the curated list; otherwise no preselection and the user must choose | Right for most target users; never silently wrong for unsupported regions | A small region-to-currency table (euro-area countries map to EUR); the locale may lack a region (to verify on Hermes) | Low |
| **C.** No default; the user always chooses | Never wrong | An extra step on every new calculation until a Settings default exists | Lowest |

**Recommendation: B.** Once the user sets a default in Settings, it always wins. Whether the Rent details screen should instead remember the last-used currency is open; this paper recommends not doing so, so that Settings stays the single default.

### Q9 — Currency per calculation

Documented already: the user chooses a supported currency for each calculation, and each calculation has exactly one currency (`PRD.md` §6–§7). **Recommendation:** confirm it. The Settings default only pre-fills new calculations.

### Q10 — Changing currency after an amount is entered (draft or saved calculation)

| Option | Advantages | Disadvantages |
|---|---|---|
| **A.** Keep the decimal value the user entered and relabel it (no conversion, per D-012); recalculate minor units for the new exponent; if the value has too many decimals for the new currency (USD 1,500.50 → JPY), show an error requiring correction | What the user sees stays the same; nothing changes silently | The draft must keep the entered text or the decimal value |
| **B.** Keep the minor units | Trivial | The meaning changes silently: 150,050 minor units are USD 1,500.50 but JPY 150,050 |
| **C.** Clear the amount | Simple | Loses input |

**Recommendation: A.** On a saved calculation, the currency is then a changed field and is validated on Save (consistent with OD-08's changed-field principle).

## 7. Area units and input precision

### Q11 — Supported units

| Option | Advantages | Disadvantages |
|---|---|---|
| **A.** m² and ft² (documented) | Matches the documents and the SQLite `CHECK` | Excludes local units such as square yards |
| **B.** Add square yards or other units | Broader local fit | Needs a migration of the `area_unit` `CHECK`, and more metadata and tests |

**Recommendation: A.** Other units can follow later through a migration.

### Q12 — Default area unit (before the user sets one in Settings)

| Option | Advantages | Disadvantages |
|---|---|---|
| **A.** Fixed m² | Simple; international default | Wrong for markets that measure rooms in ft² |
| **B.** Fixed ft² | Fits several target markets | Wrong for metric markets |
| **C.** From the device region with a short ft² table, otherwise m² | Right for most users | A table whose contents are a product judgement |

**Recommendation: C**, with the proposed table to be confirmed by you: ft² for US, IN, PK and BD; m² elsewhere. GB, CA, AE and SA mix both units in practice and need your decision. The Settings default wins once set.

### Q13 — Area input precision, separators and digits

Already documented: at most three decimal places, rejecting excess precision (`CALCULATION_RULES.md` §2).

**Recommendation:** use the same parser rules as money (Q4–Q7) with a fixed three decimal places: positive values only, point or comma, no grouping, normalised digits, and at most 12 digits before the separator.

The 12-digit bound (999,999,999,999.999 units = 999,999,999,999,999 milliunits) restates the existing SQLite safe-integer `CHECK` as a digit rule. It is **not** a realistic area maximum. OD-08 recorded that no area maximum was introduced; whether to add even this digit bound is your choice. The alternative is to reject only above the safe-integer bound.

### Q14 — Conversion between units

Fact: the allocation depends only on each room's share of the total score. Multiplying every room's area by the same factor leaves every share, and therefore every allocation, unchanged. Because each calculation uses one unit (documented), **no conversion is needed at storage or calculation boundaries**: values are stored and calculated in the unit the user entered. The only open case is the user changing the unit after entering areas.

| Option | Advantages | Disadvantages |
|---|---|---|
| **A.** Relabel: keep the numbers and change the unit, with a confirmation when any room has an area | Results are provably unchanged; right when the unit was picked by mistake; no rounding | If the user wanted the physical areas converted, they must retype them |
| **B.** Convert each area (1 ft² = 0.09290304 m², exact) and round to 0.001 using integer arithmetic | Areas stay physically correct | Rounding to 0.001 can change ratios and so move an allocation by a minor unit; switching back and forth drifts; more code and tests |
| **C.** Ask each time whether to relabel or convert | User decides | Both code paths plus a harder dialog |

**Recommendation: A.** It never changes results and needs no rounding. The confirmation says that the numbers will not be converted.

### Q15 — Area display format and location

OD-09 covers currency only.

| Option | Advantages | Disadvantages |
|---|---|---|
| **A.** A domain-owned formatter in `src/domain/area/`, mirroring OD-09: device-locale grouping, digits 0–9 (if Q16-A), trailing fraction zeros removed ("120 ft²", "11.148 m²"), unit shown as "m²"/"ft²" with the accessibility label "square metres"/"square feet" | Consistent with OD-09; compact | One more formatter to test |
| **B.** Always show three decimals ("120.000 ft²") | Shows the stored precision | Noisy for the common whole-number case |

**Recommendation: A.**

## 8. Monetary display (OD-09 follow-ups)

### Q16 — Display digits

| Option | Advantages | Disadvantages |
|---|---|---|
| **A.** Always digits 0–9 (`numberingSystem: 'latn'`), with locale grouping and decimal separator | Same digits on every device; matches normalised input (Q6-B); a shared text summary stays readable across locales; fewer test permutations | Users whose locale uses other numerals (for example `ar-SA`, §3) see 0–9 |
| **B.** The locale's default numerals | Fully native appearance | Different digits per device; more test cases; amounts in shared summaries depend on the sender's locale |

**Recommendation: A.**

### Q17 — Fallback formatter output

The fallback is used when `Intl` or `Intl.NumberFormat` is missing, or when constructing or calling it throws (for example, an unsupported currency).

| Option | Advantages | Disadvantages |
|---|---|---|
| **A.** `CODE` + regular space (U+0020) + integer part grouped in threes with "," + "." + exactly `exponent` fraction digits (none when the exponent is 0); independent of locale | Deterministic; easy to test; close to the `en` primary output | Ignores the device locale (acceptable for a fallback) |
| **B.** As A without grouping ("USD 1234.50") | Simplest | Large amounts are hard to read |
| **C.** Hand-written locale-aware grouping and separators | Closest to the primary output | Duplicates `Intl` with a locale table; high complexity |

**Recommendation: A.** Examples:

| Currency (exponent) | Minor units | Fallback output |
|---|---|---|
| JPY (0) | 0 | `JPY 0` |
| JPY (0) | 1235 | `JPY 1,235` |
| USD (2) | 0 | `USD 0.00` |
| USD (2) | 123450 | `USD 1,234.50` |
| PKR (2) | 6000000 | `PKR 60,000.00` |
| KWD (3) | 5 | `KWD 0.005` |
| KWD (3) | 1234500 | `KWD 1,234.500` |
| USD (2), Q2-B maximum | 99999999999999 | `USD 999,999,999,999.99` |

Zero and negative values:
- **Zero** must format correctly: a room or occupant can be allocated 0 when the rent has fewer minor units than there are rooms or occupants.
- **Negative** amounts never occur in the domain (rent is positive, allocations are 0 or more). **Recommendation:** the formatter rejects negative input with a domain error rather than defining a negative format. The alternative is to format as `-USD 5.00`.

For reference, the primary path under OD-09 and these recommendations would use `style: 'currency'`, `currencyDisplay: 'code'`, minimum and maximum fraction digits equal to the exponent, `numberingSystem: 'latn'`, and the exact decimal string as input. Whether Hermes formats string input exactly is **unverified**. If it does not, FR-103 must format the integer and fraction parts separately or use the fallback. Primary output contains invisible characters (§3), so tests should compare against the runtime's own output for a fixed locale, or normalise those characters.

## 9. Summary of recommendations

| # | Question | Recommendation | Kind |
|---|---|---|---|
| Q1 | Curated list | PRD 10 + KWD, BHD, OMR, JPY (14) | Product choice |
| Q2 | Maximum rent | At most 12 digits before the decimal point | Product choice restating the safe-integer limit |
| Q3 | Metadata changes | Stored code and exponent stay authoritative for saved records; imports use current metadata | Product and data rule |
| Q4 | Decimal separator | Point or comma; one separator at most; live preview | Product choice |
| Q5 | Grouping | Rejected | Product choice |
| Q6 | Input digits | 0–9 plus normalised Arabic-Indic, Extended Arabic-Indic, Devanagari and Bengali digits | Product choice |
| Q7 | Other input rules | Table in §5 | Product choice |
| Q8 | Default currency | From device region if supported, else user chooses; Settings wins | Product choice |
| Q9 | Currency per calculation | Confirm documented behaviour | Confirmation |
| Q10 | Currency change | Keep decimal value, relabel, revalidate | Product choice |
| Q11 | Area units | m² and ft² | Confirmation |
| Q12 | Default area unit | From device region (table to confirm), else m²; Settings wins | Product choice |
| Q13 | Area input | Same parser rules as money, 3 decimals, 12-digit bound | Product choice |
| Q14 | Unit change | Relabel with confirmation; never convert | Product choice |
| Q15 | Area display | Domain formatter, trailing zeros removed | Architecture and product choice |
| Q16 | Display digits | Always 0–9 | Product choice |
| Q17 | Fallback output | `CODE 1,234.50`; zero supported; negative rejected | Product choice |

## 10. Implementation consequences (if the recommendations are approved)

- **FR-103 domain:**
  - currency metadata (code, exponent, English name, regions for defaults)
  - amount parser returning integer minor units
  - OD-09 currency formatter with fallback
  - area parser returning milliunits
  - area formatter (Q15)
  - validators for the rent and area digit bounds, curated codes and exponent consistency
- **Monetary input forms (Phase 2, FR-202):**
  - `decimal-pad` keyboard
  - field maximum length from the 12-digit rule
  - live interpreted-value preview
  - specific error messages
  - device checks of keyboards in comma locales and with non-Latin digits on iOS and Android
- **Area input and storage (FR-203):**
  - values stored in the entered unit, with no conversion
  - unit-change confirmation dialog
  - no SQLite schema change: the existing `CHECK` constraints stay and no migration is needed
- **Calculation precision:**
  - algorithm version 1 is unchanged
  - no floating point
  - inputs stay at or below 999,999,999,999,999, within the safe-integer range; BigInt intermediates per OD-05
- **Export and import:**
  - JSON keeps integer minor units, code, exponent and milliunits; it never contains formatted text
  - import validates the curated code, exponent match (Q3) and digit bounds
  - existing approved import rules are unchanged
- **Tests:**
  - parser tables for every rule, digit script and exponent (0, 2, 3), at 12 and 13 digits, and for each separator case
  - formatter tests with fixed locales on Node, fallback tests, and a Hermes device check
  - region-default tests
  - currency-change revalidation tests
  - a test that relabelling every area leaves allocations identical
  - import tests for unknown codes, mismatched exponents and out-of-range values

## 11. Gaps and conflicts found in the existing documentation

1. `PRD.md` §7 says the list is "including" ten currencies: it is unclear whether that is a minimum or the exact list (Q1).
2. `DATABASE_SCHEMA.md` validates the stored exponent "against currency metadata", which would break saved records if metadata changes (Q3).
3. Settings defaults are documented, but their initial values are not (Q8, Q12).
4. Changing currency or area unit after entering values is not specified (Q10, Q14).
5. Input syntax (separators, grouping, digits) is not specified; `CALCULATION_RULES.md` §9 says only "parse user-entered decimal strings" (Q4–Q7).
6. No product maximum rent exists; only the safe-integer bound (Q2).
7. Area display and its location are not covered by OD-09 (Q15).
8. The app's UI language is not specified; this affects currency names. This paper does not decide it.
9. The PRD's PKR example (two decimal places) agrees with ISO 4217 but not with ICU's default; OD-09 already resolves this in FairRent's favour.

No contradiction with an approved decision was found.

## 12. Documents an approval would change (not applied)

- `PHASE0_DECISIONS.md`: record the approved answers; tick nothing else.
- `PRD.md` §6–§7: currency list, defaults, input and display rules.
- `CALCULATION_RULES.md` §2 and §9: parser rules, digit bounds, metadata rule (Q3).
- `DATABASE_SCHEMA.md`: the Q3 clarification and import checks; no DDL change.
- `SCREEN_SPECIFICATIONS.md` §3.2, §3.4 and §3.10: input behaviour, preview, unit-change confirmation, defaults.
- `IMPLEMENTATION_PLAN.md`: tick "Approve currency and area-unit behaviour" only after approval, which removes FR-103's last blocker.
