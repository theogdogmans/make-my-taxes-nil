// State college-athlete (NIL) law summaries.
//
// Source: "Laws on the books: state NIL and college-athlete laws" (College Football Business),
// current as of 2026-10-15. That table cross-checks The Drake Group Education Fund database,
// Athlete Agent Labs, MultiState and the state legislature sites where available.
//
// These are plain-language summaries for planning. They are not legal advice, and state laws
// change often. Check your state legislature before relying on any single item.

export const NIL_LAWS_AS_OF = "October 15, 2026";

/** Federal bill that would replace conflicting state NIL laws if enacted. */
export const FEDERAL_NIL_BILL = {
  name: "Protect College Sports Act (S. 4668)",
  status:
    "Passed the Senate 77-22 on Sept. 28, 2026. Held at the House desk since Oct. 5, 2026. As of Dec. 1, 2026, House leaders were still deciding whether to bring the Senate text or an amended version to a floor vote. Not law.",
  effect:
    "If enacted, it would set national rules on athlete pay, eligibility, transfers and agents, and would preempt state NIL laws that conflict with it.",
} as const;

/**
 * How a state's law treats schools paying athletes directly:
 * - allowed: schools may pay athletes directly (subject to the conditions noted)
 * - facilitation_only: schools may help arrange deals, but direct school pay is not clearly allowed
 * - restricted: prohibited or limited for some athletes (see summary)
 * - not_addressed: the summary does not mention school pay
 * - sources_disagree: trackers disagree on this point
 * - no_law: no operative state NIL law
 */
export type SchoolPayRule =
  | "allowed"
  | "facilitation_only"
  | "restricted"
  | "not_addressed"
  | "sources_disagree"
  | "no_law";

/**
 * - in_force: a state NIL statute is in effect
 * - agent_only: only agent or records statutes apply
 * - no_law: no operative state NIL law
 * - expired: the law expired and was not renewed
 * - disputed: trackers disagree on whether a law exists
 */
export type NilLawStatus = "in_force" | "agent_only" | "no_law" | "expired" | "disputed";

/**
 * - primary: checked against the legislature or official text
 * - cross_checked: two trackers agree
 * - conflict: trackers disagree; confirm before relying on it
 */
export type NilVerification = "primary" | "cross_checked" | "conflict";

export type StateNilLaw = {
  code: string;
  status: NilLawStatus;
  schoolPay: SchoolPayRule;
  /** Short statute reference, when there is one. */
  citation?: string;
  /** Plain-language summary of what the sources say. */
  summary: string;
  verification: NilVerification;
  /** What the sources disagree about, when verification is "conflict". */
  conflictNote?: string;
  /** A tax-related item from the NIL law that the calculator does not model. */
  taxNote?: string;
};

export const STATE_NIL_LAWS: readonly StateNilLaw[] = [
  { code: "AL", status: "no_law", schoolPay: "no_law", verification: "cross_checked",
    summary: "The 2021 NIL law was repealed in 2022. The Alabama Athlete Agents Regulatory Act still governs agents." },
  { code: "AK", status: "no_law", schoolPay: "no_law", verification: "cross_checked",
    summary: "No state NIL law listed." },
  { code: "AZ", status: "in_force", schoolPay: "restricted", citation: "Ariz. Rev. Stat. § 15-1892", verification: "cross_checked",
    summary: "Athletes must disclose a deal before signing. Athletes are not employees. School direct pay for prospective athletes is prohibited (Drake). Athlete Agent Labs says direct pay for opted-in Division I schools runs under the House settlement." },
  { code: "AR", status: "in_force", schoolPay: "allowed", citation: "Ark. Code Ann. §§ 4-75-1301 to -1308", verification: "conflict",
    conflictNote: "Trackers cite different amendment numbers for the 2025 change. Legislature records confirm Act 839 of 2025.",
    summary: "Schools, foundations and authorized entities may pay athletes for NIL (Act 839 of 2025). Representatives must be licensed by the state. Athletes are not employees.",
    taxNote: "Act 839 of 2025 exempts only NIL or revenue-share pay received from an institution of higher education. Private sponsorships and other third-party deals stay taxable (Ark. Att'y Gen. Op. 2026-063). This calculator does not model the school-pay exemption, so Arkansas results can overstate tax when income is school-paid." },
  { code: "CA", status: "in_force", schoolPay: "restricted", citation: "Cal. Educ. Code § 67456", verification: "cross_checked",
    summary: "Fair Pay to Play Act. School direct pay for prospective athletes is prohibited (Drake). Agents must be state-licensed and follow the federal SPARTA act. The statute is silent on employee status. Pending bills were not verified." },
  { code: "CO", status: "in_force", schoolPay: "allowed", citation: "Colo. Rev. Stat. § 23-16-301", verification: "conflict",
    conflictNote: "Trackers name different original bills (SB 20-123 / HB 21-1328 vs. HB 21-1232).",
    summary: "Schools may pay athletes directly (HB 25-1041, effective Aug. 6, 2025). Schools report annual NIL spending by gender and sport. NIL contracts are exempt from the Colorado Open Records Act." },
  { code: "CT", status: "in_force", schoolPay: "sources_disagree", citation: "Conn. Gen. Stat. § 10a-56", verification: "conflict",
    conflictNote: "Athlete Agent Labs reports a 2025 revenue-sharing amendment (HB 6446) that Drake does not list. Unverified.",
    summary: "Athletes submit copies of contracts to the school. Athletes may use school marks (2022)." },
  { code: "DE", status: "in_force", schoolPay: "not_addressed", verification: "conflict",
    conflictNote: "Trackers name different bills and effective dates (HB 199, 2021 vs. SB 297, 2023). Unverified.",
    summary: "Athletes disclose deals to the athletic director within 72 hours or before the next event. Prohibited categories include adult entertainment, alcohol, gambling, tobacco, pharmaceuticals and weapons (AAL)." },
  { code: "DC", status: "disputed", schoolPay: "sources_disagree", citation: "D.C. Code § 38-1631.05", verification: "conflict",
    conflictNote: "Drake lists a D.C. law effective Feb. 23, 2023. Athlete Agent Labs lists no D.C. law. Not verified against the D.C. Code.",
    summary: "Per Drake, schools, conferences and the NCAA may help athletes choose or pay NIL agents." },
  { code: "FL", status: "in_force", schoolPay: "allowed", citation: "Fla. Stat. § 1006.74", verification: "conflict",
    conflictNote: "Drake still describes school pay as prohibited under the 2021 text. The enrolled 2023 bill (HB 7-B) removed that ban.",
    summary: "The 2023 change (HB 7-B) removed the ban on schools and boosters causing NIL pay. Pay-for-play and recruiting-inducement limits remain. There is no state revenue-sharing statute. A Board of Governors emergency rule lets universities move up to $22.5M a year of non-athletic auxiliary funds to athletics through FY2028 (AP). Agents must be licensed; attorneys must be Florida Bar members." },
  { code: "GA", status: "expired", schoolPay: "no_law", citation: "O.C.G.A. § 20-3-683 (sunset)", verification: "conflict",
    conflictNote: "Athlete Agent Labs says HB 617 remains in force. The statute's sunset language and the governor's order say it expired June 30, 2025.",
    summary: "The 2021 law expired on June 30, 2025 under its own sunset clause. A 2024 governor's executive order ended when the House settlement took effect. Treat as no operative state law." },
  { code: "HI", status: "no_law", schoolPay: "no_law", verification: "cross_checked",
    summary: "No state NIL law listed." },
  { code: "ID", status: "no_law", schoolPay: "no_law", verification: "cross_checked",
    summary: "No state NIL law listed." },
  { code: "IL", status: "in_force", schoolPay: "allowed", citation: "110 ILCS 190 (Student-Athlete Endorsement Rights Act)", verification: "conflict",
    conflictNote: "Trackers differ on which bill was the original 2021 law.",
    summary: "Since Jan. 1, 2025 (HB 307), schools may pay athletes directly or indirectly when allowed by court order, settlement, governing body or school policy. NIL agreements are exempt from public records. Athletes are not employees of a school, conference or the NCAA." },
  { code: "IN", status: "no_law", schoolPay: "no_law", verification: "cross_checked",
    summary: "No state NIL law. The 2021 bill (HB 1217) died. High school NIL is set by IHSAA rule." },
  { code: "IA", status: "no_law", schoolPay: "no_law", verification: "cross_checked",
    summary: "No state NIL law. 2021 Senate bills did not become law." },
  { code: "KS", status: "no_law", schoolPay: "no_law", verification: "cross_checked",
    summary: "No state NIL law. HB 2264 died in the Senate in May 2022." },
  { code: "KY", status: "in_force", schoolPay: "allowed", citation: "Ky. Rev. Stat. §§ 164.6941-.6951", verification: "cross_checked",
    summary: "Schools may pay athletes directly, including revenue sharing (SB 3, March 2025). Athletes disclose before signing, and the school has 3 business days to flag conflicts. Athlete-school agreements are exempt from the Open Records Act." },
  { code: "LA", status: "in_force", schoolPay: "allowed", citation: "La. R.S. 17:3701 et seq.", verification: "primary",
    summary: "Executive Order JML 25-059 (May 2025) lets schools facilitate or directly pay NIL, with no state funds. HB 639 (2025) raised the sports-betting tax to 21.5% to help universities cover revenue-sharing costs. Agents must register with the Attorney General and follow SPARTA." },
  { code: "ME", status: "in_force", schoolPay: "not_addressed", citation: "Me. Stat. tit. 20-A, § 12972", verification: "cross_checked",
    summary: "Representation by agents is allowed. Athletes are not employees." },
  { code: "MD", status: "in_force", schoolPay: "restricted", citation: "Md. Code, Educ. § 15-131", verification: "cross_checked",
    summary: "Jordan McNair Safe and Fair Play Act (effective July 1, 2023). School direct pay for prospective athletes is prohibited (Drake). Athletes disclose to a school official. Agent representation is allowed." },
  { code: "MA", status: "no_law", schoolPay: "no_law", verification: "cross_checked",
    summary: "No state NIL law. H. 1930 (introduced Feb. 27, 2025) is pending in the Senate Ways and Means committee." },
  { code: "MI", status: "in_force", schoolPay: "restricted", citation: "Mich. Comp. Laws §§ 390.1731-.1741", verification: "conflict",
    conflictNote: "Drake lists an effective date of April 1, 2021. The Legislature and Athlete Agent Labs show the main provisions took effect Dec. 31, 2022.",
    summary: "School direct pay for prospective athletes is prohibited (Drake). Athletes disclose at least 7 days before signing (AAL). Banned categories include alcohol, tobacco, gambling, weapons, pharmaceuticals, drugs and adult entertainment. HB 4643 (2025) is pending." },
  { code: "MN", status: "no_law", schoolPay: "no_law", verification: "cross_checked",
    summary: "No state NIL law. HF 3329 died in 2020." },
  { code: "MS", status: "in_force", schoolPay: "allowed", citation: "Miss. Code §§ 37-97-101 to -109", verification: "conflict",
    conflictNote: "Drake still summarizes the 2021 text, which prohibited school pay. SB 2417 (2024) rewrote the act to allow third-party pay and school involvement.",
    summary: "Athletes disclose to the school before deals take effect. Agents must be licensed and registered with the state; UAAA and SPARTA apply." },
  { code: "MO", status: "in_force", schoolPay: "facilitation_only", citation: "RSMo § 173.280", verification: "primary",
    summary: "HB 417 (effective Aug. 28, 2023) lets staff and coaches help create and negotiate deals. Athletes disclose after signing. In-state recruits who sign a National Letter of Intent may earn NIL before enrolling." },
  { code: "MT", status: "in_force", schoolPay: "sources_disagree", citation: "Mont. Code § 20-1-232", verification: "conflict",
    conflictNote: "The Capitol Tracker shows SB 482 (2025) signed. Athlete Agent Labs says that amendment was pending. SB 271 (2025) would remove the ban on direct school pay; its final status was not verified.",
    summary: "Athletes disclose to a school official. Agent representation is allowed. Written NIL contracts were added by SB 482 (2025)." },
  { code: "NE", status: "in_force", schoolPay: "facilitation_only", citation: "Neb. Rev. Stat. §§ 48-3601 to -3609", verification: "conflict",
    conflictNote: "Trackers disagree on the effective date (2021 vs. 2023).",
    summary: "LB 1393 (2024) lets schools assist with deals (AAL). Schools may not disclose terms an athlete treats as trade secrets. Athletes or schools may sue the NCAA or a school for violations." },
  { code: "NV", status: "in_force", schoolPay: "allowed", citation: "Nev. Rev. Stat. §§ 398.300-.330", verification: "conflict",
    conflictNote: "Trackers cite different bills (AB 254 in 2021 vs. SB 293 in 2025). Unverified.",
    summary: "Per Drake, school pay is permitted for current athletes. NIL contracts are not public records." },
  { code: "NH", status: "no_law", schoolPay: "no_law", verification: "cross_checked",
    summary: "No state NIL law listed." },
  { code: "NJ", status: "in_force", schoolPay: "allowed", citation: "N.J.S.A. 18A:3B-89.3 to -89.8", verification: "primary",
    summary: "P.L. 2025, c.110 (effective July 22, 2025) replaced the 2020 Fair Play Act. Four-year schools that offer athletic scholarships may contract with and pay athletes directly. Athletes disclose to a school official right after signing. Athletes under 21 may not make deals for alcohol, tobacco, e-cigarettes or cannabis." },
  { code: "NM", status: "in_force", schoolPay: "restricted", citation: "N.M. Stat. § 21-31-3", verification: "conflict",
    conflictNote: "Drake cites an earlier 2020 bill (SB 191). Athlete Agent Labs cites the 2021 act.",
    summary: "Student Athlete Endorsement Act (effective July 1, 2021). School direct pay for current and prospective athletes is prohibited (Drake). Schools cannot restrict athletes' footwear choice in team activities (AAL)." },
  { code: "NY", status: "in_force", schoolPay: "restricted", citation: "N.Y. Educ. Law § 6438-c", verification: "cross_checked",
    summary: "Collegiate Athletic Participation Compensation Act (effective Jan. 1, 2023). School direct pay for prospective athletes is prohibited (Drake). Athletes disclose to a school official. NCAA and conferences may not penalize athletes for compliant NIL (2023 amendment)." },
  { code: "NC", status: "agent_only", schoolPay: "not_addressed", citation: "G.S. 78C, art. 9; G.S. 132-1.2", verification: "primary",
    summary: "No comprehensive NIL law. NIL agency contracts are regulated (14-day cancellation). Agents tied to a school in the prior two years may not represent its athletes. Records of athletes' NIL contracts are exempt from public records (retroactive to July 1, 2025)." },
  { code: "ND", status: "no_law", schoolPay: "no_law", verification: "cross_checked",
    summary: "No state NIL law listed." },
  { code: "OH", status: "in_force", schoolPay: "not_addressed", citation: "Ohio Rev. Code ch. 3376", verification: "primary",
    summary: "HB 184 (signed Dec. 19, 2025; effective Mar. 20, 2026): NIL contracts may not run past eligibility, disputes stay in Ohio courts, and agents must hold athlete money in trust accounts. Schools may bar alcohol, marijuana and adult-entertainment deals." },
  { code: "OK", status: "in_force", schoolPay: "allowed", citation: "Okla. Stat. tit. 70, § 820 et seq.", verification: "conflict",
    conflictNote: "Athlete Agent Labs says SB 490 was pending. The Oklahoma Legislature shows it enacted in May 2025.",
    summary: "Student Athlete NIL Rights Act (effective May 28, 2021). SB 490 (May 2025) lets schools facilitate NIL and revenue sharing, with no appropriated funds. Athletes disclose to a school official within 72 hours or before the next event. Agents must register with the state." },
  { code: "OR", status: "in_force", schoolPay: "restricted", citation: "Or. Rev. Stat. § 702.200", verification: "cross_checked",
    summary: "School direct pay is prohibited for current and prospective athletes (Drake summary). Athletes disclose to a school official. UAAA applies. No agent who represented the school in the prior four years may represent its athletes." },
  { code: "PA", status: "in_force", schoolPay: "not_addressed", citation: "24 P.S. Art. XX-M (Public School Code)", verification: "primary",
    summary: "Article XX-M (effective July 17, 2024). Disclosure may be required by school policy. Agents must be admitted to practice in Pennsylvania. Executed deals are not public records. Athletes are owed royalties for jerseys, video games and trading cards." },
  { code: "RI", status: "no_law", schoolPay: "no_law", verification: "cross_checked",
    summary: "No state NIL law listed." },
  { code: "SC", status: "in_force", schoolPay: "facilitation_only", citation: "S.C. Code §§ 59-158-10 to -60", verification: "cross_checked",
    summary: "H. 4957 (May 2024) lets schools identify, create and facilitate NIL deals, with no appropriated funds. Agents register with the Department of Consumer Affairs. Banned categories include tobacco, alcohol, illegal substances and gambling. A deal may not run past eligibility." },
  { code: "SD", status: "no_law", schoolPay: "no_law", verification: "cross_checked",
    summary: "No state NIL law listed." },
  { code: "TN", status: "in_force", schoolPay: "allowed", citation: "Tenn. Code § 49-7-2801 et seq.", verification: "cross_checked",
    summary: "SB 536 / HB 194 (May 2025): NIL pay is unlimited unless limited by federal law, a court order or an antitrust exemption. Athletes disclose to the school and file annual reports. Schools are not required to follow NCAA rules that reduce competition." },
  { code: "TX", status: "in_force", schoolPay: "allowed", citation: "Tex. Educ. Code § 51.9246", verification: "cross_checked",
    summary: "HB 126 (2025) lets public universities pay athletes directly, consistent with the settlement. Athletes are not employees. Contracts may not extend past participation." },
  { code: "UT", status: "in_force", schoolPay: "allowed", citation: "Utah Code § 53H-6-202", verification: "primary",
    summary: "Schools may pay athletes directly, but not from state appropriations or student fees (2025 change, HB 479 per AAL). Agreements over $600 go to the school for written conflict review. NIL agreements are exempt from GRAMA." },
  { code: "VT", status: "no_law", schoolPay: "no_law", verification: "cross_checked",
    summary: "No state NIL law listed." },
  { code: "VA", status: "in_force", schoolPay: "allowed", citation: "Va. Code § 23.1-408.1", verification: "cross_checked",
    summary: "Schools may pay athletes directly (HB 1505, 2024). The NCAA may not punish schools or athletes for school-paid NIL. HB 971 (2026) adds biometric-data protections for athletes." },
  { code: "WA", status: "in_force", schoolPay: "allowed", citation: "Wash. Rev. Code § 42.52.807", verification: "cross_checked",
    summary: "Effective June 6, 2024 (SB 5913). School direct pay is permitted (Drake). Public employees may use state resources to advise athletes on NIL." },
  { code: "WV", status: "in_force", schoolPay: "allowed", citation: "W. Va. Code § 18B-22-1 et seq. (NIL Protection Act)", verification: "conflict",
    conflictNote: "Drake summarizes school pay as prohibited. The enrolled bill authorizes revenue sharing with no legislative appropriations.",
    summary: "Effective April 10, 2025 (HB 2576). Revenue sharing is authorized with no legislative appropriations. Athletes disclose to the school. Banned categories include alcohol, gambling, cannabis and adult content." },
  { code: "WI", status: "in_force", schoolPay: "allowed", citation: "Wis. Stat. § 36.11(12) (2025 Wisconsin Act 203)", verification: "cross_checked",
    summary: "Effective April 10, 2026 (AB 1034). School direct pay is permitted (Drake). Athletes disclose before signing. Records on athletic program revenue and NIL contracts are exempt from open-records law. Athletes are not employees." },
  { code: "WY", status: "no_law", schoolPay: "no_law", verification: "cross_checked",
    summary: "No state NIL law listed." },
];

export function getStateNilLaw(code: string): StateNilLaw | undefined {
  return STATE_NIL_LAWS.find((s) => s.code === code);
}

export const SCHOOL_PAY_LABEL: Record<SchoolPayRule, string> = {
  allowed: "Schools may pay athletes directly",
  facilitation_only: "Schools may help arrange deals (direct pay not clearly allowed)",
  restricted: "Direct school pay restricted for some athletes",
  not_addressed: "Summary does not address school pay",
  sources_disagree: "Sources disagree on school pay",
  no_law: "No state NIL law",
};

export const STATUS_LABEL: Record<NilLawStatus, string> = {
  in_force: "State NIL law in force",
  agent_only: "Agent and records law only",
  no_law: "No state NIL law",
  expired: "Law expired",
  disputed: "Disputed (trackers disagree)",
};
