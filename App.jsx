import { useState } from "react";

// ─────────────────────────────────────────────────────────────────────────────
// MOCK SAFER API — simulates what FMCSA Query API returns on DOT# lookup
// In production this calls: https://mobile.fmcsa.dot.gov/qc/services/carriers/{dotNumber}
// with a free API key from ai.fmcsa.dot.gov
// ─────────────────────────────────────────────────────────────────────────────
const MOCK_SAFER_DATA = {
  legalName: "My Trucking Co. LLC",
  dbaName: "",
  dotNumber: "1234567",
  dotStatus: "ACTIVE",
  authorityStatus: "ACTIVE",
  operationClassification: "Auth. For Hire",
  carrierOperation: "Interstate",
  hm: "N",
  pc: "N",
  mcs150Date: "2024-08-15",
  mcs150Mileage: "87500",
  insuranceOnFile: "YES",
  insuranceRequired: "$750,000",
  safetyRating: "None (New Entrant)",
  outOfServiceDate: null,
  totalDrivers: 2,
  totalPowerUnits: 2,
  physicalAddress: "1200 Industrial Blvd, San Antonio TX 78201",
  phone: "(210) 555-0182",
};

// ─────────────────────────────────────────────────────────────────────────────
// KNOWLEDGE BASE — updated for 2026 changes
// ─────────────────────────────────────────────────────────────────────────────
const KB = {
  "GEN-001":{ why:"FMCSA uses your MCS-150 to know who you are, what you haul, and your mileage. Outdated info can flag your authority and will be caught immediately in any audit.", whatHappens:"Operating with stale MCS-150 data can result in civil penalties and your authority being placed out of service.", penalty:"$1,000 – $10,000", auditRisk:"High — first thing auditors check", howTo:"Log into safer.fmcsa.dot.gov and update your MCS-150. Takes about 10 minutes. Required every 24 months OR when key info changes — whichever comes first.", resource:"https://www.fmcsa.dot.gov/registration/update-mcs-150", resourceLabel:"Update MCS-150 — FMCSA.gov" },
  "GEN-003":{ why:"After any FMCSA-defined accident you must record it in an accident register within 24 hours and keep the record for 3 years. A qualifying accident involves a fatality, injury requiring medical treatment away from the scene, or a disabled vehicle requiring towing.", whatHappens:"No accident register = automatic audit failure. Missing or incomplete entries are treated as willful non-compliance.", penalty:"$1,000 – $11,000 per incident", auditRisk:"Critical — auto-fail in new entrant audit", howTo:"Record: date, location, driver name, injuries, fatalities, tow required, and hazmat spill. Attach police report if available. Log it in DOT Ready immediately.", resource:"https://ecfr.io/Title-49/Section-390.15", resourceLabel:"49 CFR 390.15 — Accident Register" },
  "BOC3":{ why:"For-hire interstate carriers must designate process agents in every state where they operate by filing Form BOC-3. This is required before your operating authority activates — it's a day-one filing.", whatHappens:"No current BOC-3 = authority will not activate. If it lapses, your authority can be suspended.", penalty:"Authority suspension", auditRisk:"Critical — checked before authority is granted", howTo:"Contact a BOC-3 filing service (most charge $30–50 one-time). They designate agents in all 48 contiguous states. File with FMCSA before you haul your first load.", resource:"https://www.fmcsa.dot.gov/registration/form-boc-3", resourceLabel:"BOC-3 Filing — FMCSA.gov" },
  "DA-001":{ why:"Any carrier with CDL drivers must have a DOT drug and alcohol testing program. No exceptions — including one-truck owner-operators driving themselves.", whatHappens:"No program = automatic critical violation and audit failure. Authority can be revoked.", penalty:"$4,000 – $16,000+", auditRisk:"Critical — #1 new entrant audit failure", howTo:"Join a DOT-compliant consortium/TPA. They handle the random pool, testing coordination, and reporting. Cost ~$100–200/year per driver. Must be enrolled BEFORE any driver operates.", resource:"https://www.fmcsa.dot.gov/regulations/drug-alcohol-testing", resourceLabel:"FMCSA Drug & Alcohol Testing" },
  "DA-002":{ why:"Every new CDL driver must pass a DOT drug test before their first safety-sensitive trip. A verified negative result must be on file before they drive.", whatHappens:"Allowing a driver to operate without a pre-employment drug test is a critical violation. Driver must be immediately removed from service.", penalty:"$4,000 – $16,000 per driver", auditRisk:"Critical — checked in every audit", howTo:"Contact your TPA or a local DOT-certified collection site. Order the test, wait for MRO-verified negative result, then file it before dispatch.", resource:"https://ecfr.io/Title-49/Section-382.301", resourceLabel:"49 CFR 382.301" },
  "DA-003":{ why:"⚠️ 2026 Update: When a driver tests positive or refuses a test, you must report it to the FMCSA Clearinghouse within 24 hours. Previously this window was longer. Missing this deadline is itself a violation on top of the underlying event.", whatHappens:"Late reporting = separate violation. FMCSA Clearinghouse-II now triggers automatic CDL revocation at state DMVs for drivers with unresolved prohibited status.", penalty:"$5,833 per occurrence", auditRisk:"Critical — Clearinghouse violations are electronically flagged", howTo:"The moment you receive a positive result or refusal, log into clearinghouse.fmcsa.dot.gov and report it within 24 hours. Your TPA can do this on your behalf.", resource:"https://clearinghouse.fmcsa.dot.gov", resourceLabel:"Report to Clearinghouse — Now" },
  "DA-004":{ why:"Supervisors who could reasonably suspect a driver is impaired must be trained to recognize signs of drug and alcohol misuse. This training is required by federal law and is checked in every new entrant audit.", whatHappens:"No supervisor training = automatic audit failure. Even owner-operators with no employees are expected to complete this if they could observe another driver.", penalty:"Automatic audit failure", auditRisk:"Critical — auto-fail condition", howTo:"Complete a DOT-approved Reasonable Suspicion Training course. Many TPA/consortiums include this or offer it for ~$25–50. Takes about 60 minutes. Keep the completion certificate.", resource:"https://www.fmcsa.dot.gov/regulations/drug-alcohol-testing/supervisor-training", resourceLabel:"FMCSA Supervisor Training Info" },
  "DA-005":{ why:"Before a CDL driver's first day, you must query the FMCSA Clearinghouse to check for unresolved drug/alcohol violations from prior employers. ⚠️ Owner-operators: you must register as an EMPLOYER — not a driver. Then designate a C/TPA before you can run any queries.", whatHappens:"Hiring a driver with an unresolved violation without querying first exposes you to serious liability. The driver legally cannot perform safety-sensitive functions.", penalty:"$4,000 – $16,000 per violation", auditRisk:"Critical", howTo:"Register at clearinghouse.fmcsa.dot.gov as an EMPLOYER. Owner-operators: when prompted, identify yourself as an owner-operator (employer who employs themselves). Designate a C/TPA. Then run a full query before day one.", resource:"https://clearinghouse.fmcsa.dot.gov", resourceLabel:"FMCSA Clearinghouse" },
  "DA-006":{ why:"Once a year, you must query the Clearinghouse for every active CDL driver. ⚠️ 2026 Update: Clearinghouse-II now requires state DMVs to revoke or deny CDLs for drivers with prohibited status — so missing a query could mean unknowingly dispatching a driver with a revoked CDL.", whatHappens:"Missing the annual query is a recordable violation and your liability increases significantly if the driver had a violation you should have caught.", penalty:"$1,000 – $10,000 per driver missed", auditRisk:"High", howTo:"Log into clearinghouse.fmcsa.dot.gov annually for each active driver. Run a limited query. Set reminders in DOT Ready for each driver's anniversary.", resource:"https://clearinghouse.fmcsa.dot.gov", resourceLabel:"FMCSA Clearinghouse" },
  "DQ-001":{ why:"A completed driver application is the foundation of the Driver File. Without it, you have no documented basis for hiring the driver.", whatHappens:"Missing application = incomplete Driver File = automatic violation. Auditors pull files for every driver.", penalty:"$1,000 – $11,000 per driver", auditRisk:"Critical — Driver Files account for 12% of all FMCSA violations", howTo:"Use an FMCSA-compliant driver application form (49 CFR 391.21). Must include 3-year employment history. Driver signs and dates it. Keep one folder per driver.", resource:"https://ecfr.io/Title-49/Section-391.21", resourceLabel:"49 CFR 391.21" },
  "DQ-002":{ why:"You must get the driver's driving history from every state where they held a license in the last 3 years — within 30 days of their start date.", whatHappens:"No initial driving history = incomplete Driver File. If the driver had disqualifying violations you would have caught, your liability is severe.", penalty:"$1,000 – $11,000 per driver", auditRisk:"Critical", howTo:"Contact the DMV in each state on the driver's application. Most states offer online requests for $5–15. Request within the first week to stay inside the 30-day window.", resource:"https://ecfr.io/Title-49/Section-391.23", resourceLabel:"49 CFR 391.23" },
  "DQ-003":{ why:"Before hiring, you must contact all previous safety-sensitive employers (trucking, bus, rail, pipeline, aviation) for the past 3 years and ask about any drug/alcohol violations. You must document both the inquiry and any responses.", whatHappens:"Missing prior employer verification = incomplete Driver File. This is one of the most commonly missed items auditors flag.", penalty:"$1,000 – $11,000 per driver", auditRisk:"High — frequently missed, immediately flagged", howTo:"Send a written inquiry to each prior safety-sensitive employer. Ask specifically about positive tests, refusals, and violations under DOT rules. File the inquiry letter and any responses received in the Driver File.", resource:"https://ecfr.io/Title-49/Section-391.23", resourceLabel:"49 CFR 391.23(e) — Prior Employer Check" },
  "DQ-004":{ why:"Before a driver operates a CMV, you need documented proof they were evaluated on the type of vehicle they'll drive.", whatHappens:"Missing road test documentation = incomplete Driver File violation.", penalty:"$1,000 – $11,000 per driver", auditRisk:"Medium", howTo:"If their CDL class covers the vehicle, note the license as the equivalent and file a copy. Otherwise administer a road test with a qualified examiner and file the signed certificate.", resource:"https://ecfr.io/Title-49/Section-391.31", resourceLabel:"49 CFR 391.31" },
  "DQ-005":{ why:"Every year you must pull an updated driving record for each driver and review it. This catches new violations, suspensions, or disqualifying events during employment.", whatHappens:"Missing annual driving record = critical Driver File violation. If a driver's license was suspended and you didn't catch it, you are liable for every mile they drove.", penalty:"$1,000 – $11,000 per driver per year missed", auditRisk:"Critical", howTo:"Set an annual reminder for each driver's hire anniversary. Pull their driving record from their home state DMV. File it with the date received.", resource:"https://ecfr.io/Title-49/Section-391.25", resourceLabel:"49 CFR 391.25" },
  "DQ-006":{ why:"Pulling the driving record isn't enough — you must document that a qualified person reviewed it and confirmed the driver is still qualified to drive.", whatHappens:"Record without a review note is still a violation. The note proves you actually looked at it.", penalty:"$1,000 – $11,000 per driver", auditRisk:"High", howTo:"After receiving the annual driving record, write a brief note: driver name, record date, your name, date reviewed, any violations found. Sign it. File with the record.", resource:"https://ecfr.io/Title-49/Section-391.25", resourceLabel:"49 CFR 391.25(c)" },
  "DQ-007":{ why:"CDL drivers must be physically qualified. A certified medical examiner examines them and issues a Medical Card — valid up to 24 months.\n\n⚠️ 2026 Update: Medical examiners now submit results electronically to the FMCSA National Registry. Paper Medical Cards are no longer accepted as standalone proof. Verify your driver's medical status at nationalregistry.fmcsa.dot.gov or through your state DMV CDLIS record.", whatHappens:"Expired or unverifiable medical status = driver is legally disqualified. Every mile driven after expiration is a critical violation.", penalty:"$4,000 – $16,000 per driver, per day", auditRisk:"Critical — checked at every roadside stop", howTo:"Schedule with an FMCSA-registered medical examiner (nrcme.fmcsa.dot.gov). Cost $75–150. After the exam, the examiner submits electronically — verify it appears in the National Registry within 1–2 business days. Set a 90-day reminder.", resource:"https://nationalregistry.fmcsa.dot.gov", resourceLabel:"FMCSA National Registry — Verify Medical Status" },
  "ELD-001":{ why:"Most interstate property carriers must use an FMCSA-registered ELD to record Hours of Service. ⚠️ 2026 Update: PSS ELD, Black Bear ELD, and RT ELD Plus were removed from the approved list in December 2025. As of February 7, 2026, officers can place you out of service immediately for using a revoked device.", whatHappens:"Using a revoked or non-registered ELD = immediate out-of-service order. HOS violations are 62% of all DOT citations.", penalty:"Up to $19,246 per violation", auditRisk:"Critical — verified at every roadside stop", howTo:"Verify your ELD is still on the registered list at eld.fmcsa.dot.gov before every trip. If your device was removed, replace it immediately. Short-haul operators driving within 150 air-miles may qualify for a paper log exemption.", resource:"https://eld.fmcsa.dot.gov", resourceLabel:"Verify ELD on FMCSA Registered List" },
  "VM-001":{ why:"You must have a scheduled program for inspecting, repairing, and maintaining every CMV. 'Scheduled' means planned ahead — not just fixing things when they break.", whatHappens:"No maintenance program = critical violation. Auditors ask for your PM schedule on day one. 2026: Vehicle Maintenance is now split into two separate CSA categories — 'Vehicle Maintenance' and 'Vehicle Maintenance: Driver Observed.'", penalty:"$1,000 – $16,000 per vehicle", auditRisk:"Critical", howTo:"Create a simple PM schedule: oil changes every X miles, brake checks every Y miles. Use manufacturer recommendations. Log all service in DOT Ready.", resource:"https://ecfr.io/Title-49/Section-396.3", resourceLabel:"49 CFR 396.3" },
  "VM-005":{ why:"It is illegal to operate a CMV with a known defect likely to cause an accident or breakdown. Once found, it must be repaired before the truck moves.", whatHappens:"Operating an unsafe CMV = immediate out-of-service, fines, and unlimited civil liability in any accident.", penalty:"$1,000 – $16,000; unlimited civil liability", auditRisk:"Critical", howTo:"When a defect is found, immediately flag the vehicle out-of-service in DOT Ready. Do not dispatch until a qualified mechanic certifies the repair.", resource:"https://ecfr.io/Title-49/Section-396.7", resourceLabel:"49 CFR 396.7" },
  "VM-006":{ why:"When you receive a roadside inspection report with violations, you have exactly 15 days to fix them, certify repairs, and return the report. This clock starts the moment the driver hands you the yellow form.", whatHappens:"Missing the 15-day deadline is a separate violation on top of the original inspection violations. FMCSA tracks this electronically.", penalty:"$1,000 – $16,000; compounds original violations", auditRisk:"High", howTo:"Log the inspection in DOT Ready the moment you receive it — the 15-day deadline appears immediately. Fix violations, sign the certification section, return within 15 days.", resource:"https://ecfr.io/Title-49/Section-396.9", resourceLabel:"49 CFR 396.9" },
  "VM-007":{ why:"When a driver finds a defect, they must complete a written Defect Report at end of day. ⚠️ 2026: Electronic DVIRs are now explicitly authorized by FMCSA rule effective March 23, 2026.", whatHappens:"No report when defects exist = violation. FMCSA estimates DVIRs prevent ~14,000 accidents annually — auditors take missing ones seriously.", penalty:"$1,000 – $11,000 per occurrence", auditRisk:"High", howTo:"Driver reports defects at end of day: vehicle ID, date, defects, signature. Next driver reviews and signs before operating. Keep records for 3 months minimum.", resource:"https://ecfr.io/Title-49/Section-396.11", resourceLabel:"49 CFR 396.11" },
  "VM-009":{ why:"Before operating a vehicle, the next driver must review the previous Defect Report and confirm defects were repaired. This closes the safety loop.", whatHappens:"Skipping the prior driver's review means defects could go unrepaired trip after trip. It's a separate violation.", penalty:"$1,000 – $11,000 per occurrence", auditRisk:"High", howTo:"Make it part of dispatch: driver checks the previous report, confirms repairs, signs the certification line. Takes 30 seconds.", resource:"https://ecfr.io/Title-49/Section-396.13", resourceLabel:"49 CFR 396.13" },
  "VM-010":{ why:"Every truck and trailer must pass a full annual inspection by a qualified inspector every 12 months. The inspection report must be on the vehicle at all times.", whatHappens:"Expired annual inspection = one of the most common roadside out-of-service violations. Officers check the sticker on every stop.", penalty:"$1,000 – $16,000 per vehicle; immediate OOS", auditRisk:"Critical — checked at every roadside inspection", howTo:"Schedule at a qualified shop. Get the signed report, keep a copy on the vehicle. Each tractor and trailer has its own 12-month clock — track them separately.", resource:"https://ecfr.io/Title-49/Section-396.17", resourceLabel:"49 CFR 396.17" },
  "OPS-001":{ why:"Before driving, you are legally required to be satisfied the vehicle is in safe operating condition — a pre-trip inspection of brakes, lights, tires, and emergency equipment is required every single day. ⚠️ 2026: FMCSA added 'Vehicle Maintenance: Driver Observed' as a separate CSA category — defects a driver should have caught during pre-trip now directly impact your CSA profile.", whatHappens:"Driving a vehicle with a known defect and no pre-trip check creates serious liability. Driver Observed violations are now tracked separately.", penalty:"$1,000 – $11,000", auditRisk:"High — now a separate 2026 CSA scoring category", howTo:"Walk around the truck before every run. Check brakes, steering, lights, tires, horn, wipers, mirrors, and emergency equipment. Log any defects.", resource:"https://ecfr.io/Title-49/Section-392.7", resourceLabel:"49 CFR 392.7" },
  "DOC-001":{ why:"For-hire carriers must maintain minimum insurance at all times. FMCSA monitors filings — a lapse can revoke your authority within days. Federal minimum for general freight: $750,000.", whatHappens:"Insurance lapse = automatic authority revocation. You cannot legally haul freight. Reinstatement takes weeks.", penalty:"Authority revocation; unlimited accident liability", auditRisk:"Critical — FMCSA monitors in real time", howTo:"Make sure your insurer files the MCS-90 endorsement directly with FMCSA. Set 90-day renewal reminders. Never let this lapse.", resource:"https://ecfr.io/Title-49/Part-387", resourceLabel:"49 CFR Part 387" },
  "DOC-002":{ why:"For-hire interstate carriers must maintain active operating authority. ⚠️ 2026 Update: MC numbers were eliminated in October 2025. USDOT number is now the sole federal identifier.", whatHappens:"Brokers and shippers verify authority before every load. Loss of authority = no freight, no revenue.", penalty:"$16,000+ per violation; authority revocation", auditRisk:"Critical — brokers verify on every load", howTo:"Check your authority status at safer.fmcsa.dot.gov. If suspended, address the cause immediately — usually an insurance lapse or unpaid fees. Note: MC numbers are no longer issued as of October 2025.", resource:"https://safer.fmcsa.dot.gov", resourceLabel:"Check Authority — SAFER" },
  "DOC-004":{ why:"Interstate carriers must track quarterly IFTA fuel tax filings and annual credential renewals. Missing a filing triggers penalties and license revocation.", whatHappens:"Unpaid IFTA taxes result in license revocation and inability to operate in member jurisdictions.", penalty:"Varies by state; license revocation", auditRisk:"Medium", howTo:"File quarterly returns through your base state reporting miles and fuel by state. Keep IFTA license and decals current.", resource:"https://www.iftach.org/", resourceLabel:"IFTA — iftach.org" },
  "DOC-005":{ why:"Interstate carriers need IRP apportioned registration. Your cab card must be current and on the vehicle — it's checked at every weigh station.", whatHappens:"Expired or missing cab card = immediate out-of-service at weigh stations.", penalty:"Varies by state; immediate OOS", auditRisk:"High", howTo:"Renew through your base state IRP office annually. Keep the current cab card on the vehicle at all times.", resource:"https://www.irponline.org/", resourceLabel:"IRP — irponline.org" },
  "DOC-006":{ why:"If your truck exceeds 55,000 lbs gross vehicle weight, you must pay Heavy Vehicle Use Tax (HVUT) annually using IRS Form 2290. Your stamped Schedule 1 is required for vehicle registration in most states.", whatHappens:"No current stamped Schedule 1 = you cannot renew vehicle registration, which means you cannot operate legally.", penalty:"IRS penalties + inability to register vehicle", auditRisk:"Medium — required for registration renewal", howTo:"File Form 2290 by August 31 each year (for vehicles first used in July). E-filing is fastest — IRS returns your stamped Schedule 1 within minutes. Keep it with your vehicle documents.", resource:"https://www.irs.gov/businesses/small-businesses-self-employed/trucking-tax-center", resourceLabel:"IRS Form 2290 — Trucking Tax Center" },
  "UCR":{ why:"Unified Carrier Registration (UCR) is an annual federal program requiring every interstate motor carrier to register and pay a fee. It's separate from your USDOT number and MC authority.", whatHappens:"Operating without current UCR registration is a federal violation. States can issue citations and FMCSA can flag your authority.", penalty:"$100 – $5,000 depending on state", auditRisk:"Medium", howTo:"Register at ucr.gov every year. For 1–2 trucks the fee is typically $69. Registration opens in October for the following year. Set a reminder.", resource:"https://www.ucr.gov", resourceLabel:"UCR Registration — ucr.gov" },
};

// ─────────────────────────────────────────────────────────────────────────────
// RULES ENGINE — 2026 updated
// ─────────────────────────────────────────────────────────────────────────────
const RULES = [
  { id:"GEN-001", module:"Company",  label:"USDOT / MCS-150 Profile Current",    entity:"company", priority:"High",     evidence:"MCS-150 update confirmation",          alertDays:[180,90,60,30],   citation:"49 CFR 390.19T" },
  { id:"GEN-003", module:"Company",  label:"Accident Register",                  entity:"company", priority:"Critical", evidence:"Accident register entries + reports",   alertDays:[],               citation:"49 CFR 390.15" },
  { id:"BOC3",    module:"Company",  label:"BOC-3 Process Agent Filing",         entity:"company", priority:"Critical", evidence:"BOC-3 filing confirmation",             alertDays:[],               citation:"49 CFR 366" },
  { id:"UCR",     module:"Company",  label:"UCR Annual Registration",            entity:"company", priority:"High",     evidence:"UCR registration confirmation",         alertDays:[90,60,30],       citation:"49 CFR 367" },
  { id:"DOC-001", module:"Company",  label:"Insurance Certificate Current",      entity:"company", priority:"Critical", evidence:"Insurance cert + MCS-90 filing",        alertDays:[90,60,30,7],     citation:"49 CFR Part 387" },
  { id:"DOC-002", module:"Company",  label:"Operating Authority Active",         entity:"company", priority:"Critical", evidence:"USDOT active status (MC # eliminated Oct 2025)", alertDays:[],  citation:"FMCSA Authority" },
  { id:"DOC-004", module:"Company",  label:"IFTA Fuel Tax Filing",               entity:"company", priority:"High",     evidence:"IFTA license, decals, quarterly returns",alertDays:[90,60,30],   citation:"State/IFTA" },
  { id:"DOC-006", module:"Company",  label:"IRS Form 2290 / HVUT",               entity:"company", priority:"High",     evidence:"Stamped IRS Schedule 1",                alertDays:[90,60,30],       citation:"IRS HVUT" },
  { id:"ELD-001", module:"Vehicle",  label:"ELD Verified on FMCSA Approved List",entity:"vehicle", priority:"Critical", evidence:"ELD device name + verification date",    alertDays:[90,30],          citation:"49 CFR Part 395" },
  { id:"DA-001",  module:"Driver",   label:"D&A Testing Program Enrolled",       entity:"driver",  priority:"Critical", evidence:"Consortium/TPA enrollment docs",         alertDays:[90,30],          citation:"49 CFR Part 382" },
  { id:"DA-002",  module:"Driver",   label:"Pre-Employment Drug Test Passed",    entity:"driver",  priority:"Critical", evidence:"MRO-verified negative result",           alertDays:[],               citation:"49 CFR 382.301" },
  { id:"DA-003",  module:"Driver",   label:"Positive Test / Refusal Reported",   entity:"driver",  priority:"Critical", evidence:"Clearinghouse report (within 24 hrs)",   alertDays:[],               citation:"49 CFR 382.705" },
  { id:"DA-004",  module:"Driver",   label:"Supervisor Reasonable Suspicion Training",entity:"company",priority:"Critical",evidence:"Training completion certificate",    alertDays:[],               citation:"49 CFR 382.603" },
  { id:"DA-005",  module:"Driver",   label:"Clearinghouse Check (New Hire)",     entity:"driver",  priority:"Critical", evidence:"Full query confirmation",                alertDays:[],               citation:"49 CFR 382.701" },
  { id:"DA-006",  module:"Driver",   label:"Clearinghouse Check (Annual)",       entity:"driver",  priority:"Critical", evidence:"Limited query evidence",                 alertDays:[90,60,30,7],     citation:"49 CFR 382.701" },
  { id:"DQ-001",  module:"Driver",   label:"Driver Paperwork Complete",          entity:"driver",  priority:"Critical", evidence:"Signed driver application",              alertDays:[],               citation:"49 CFR 391.21" },
  { id:"DQ-002",  module:"Driver",   label:"Driving History Check (Initial)",    entity:"driver",  priority:"Critical", evidence:"Driving record from each license state", alertDays:[15,25,30],       citation:"49 CFR 391.23" },
  { id:"DQ-003",  module:"Driver",   label:"Prior Employer Safety Check",        entity:"driver",  priority:"High",     evidence:"Written inquiry + responses on file",    alertDays:[],               citation:"49 CFR 391.23(e)" },
  { id:"DQ-004",  module:"Driver",   label:"Road Test or CDL Equivalent",        entity:"driver",  priority:"High",     evidence:"Road test cert or CDL equivalent",       alertDays:[],               citation:"49 CFR 391.31" },
  { id:"DQ-005",  module:"Driver",   label:"Annual Driving Record Check",        entity:"driver",  priority:"Critical", evidence:"Annual driving record + review note",    alertDays:[90,60,30,7],     citation:"49 CFR 391.25" },
  { id:"DQ-006",  module:"Driver",   label:"Annual Driving Record Review Note",  entity:"driver",  priority:"Critical", evidence:"Signed/dated review note",               alertDays:[90,60,30,7],     citation:"49 CFR 391.25(c)" },
  { id:"DQ-007",  module:"Driver",   label:"Medical Card (Verify Electronically)",entity:"driver", priority:"Critical", evidence:"Verified in FMCSA National Registry",    alertDays:[180,90,60,30,7], citation:"49 CFR 391.45" },
  { id:"GEN-002", module:"Vehicle",  label:"Truck Marked with Name + DOT#",      entity:"vehicle", priority:"High",     evidence:"Vehicle-side photo",                    alertDays:[],               citation:"49 CFR 390.21" },
  { id:"VM-001",  module:"Vehicle",  label:"Maintenance Schedule on File",       entity:"vehicle", priority:"Critical", evidence:"PM schedule and service records",        alertDays:[30,14,7],        citation:"49 CFR 396.3" },
  { id:"VM-005",  module:"Vehicle",  label:"No Out-of-Service Defects",          entity:"vehicle", priority:"Critical", evidence:"Defect report + repair certification",  alertDays:[],               citation:"49 CFR 396.7" },
  { id:"VM-006",  module:"Vehicle",  label:"Roadside Inspection Response",       entity:"vehicle", priority:"Critical", evidence:"Signed certification + repair docs",     alertDays:[7,12,15],        citation:"49 CFR 396.9" },
  { id:"VM-007",  module:"Vehicle",  label:"End-of-Day Defect Report",           entity:"vehicle", priority:"Critical", evidence:"Signed defect report",                  alertDays:[],               citation:"49 CFR 396.11" },
  { id:"VM-009",  module:"Vehicle",  label:"Driver Review of Prior Defect Report",entity:"vehicle",priority:"Critical", evidence:"Driver review certification",            alertDays:[],               citation:"49 CFR 396.13" },
  { id:"VM-010",  module:"Vehicle",  label:"Annual Inspection",                  entity:"vehicle", priority:"Critical", evidence:"Annual inspection report + sticker",     alertDays:[120,90,60,30,7], citation:"49 CFR 396.17" },
  { id:"OPS-001", module:"Vehicle",  label:"Pre-Trip Safety Check",              entity:"vehicle", priority:"High",     evidence:"Pre-trip checklist or defect log",       alertDays:[],               citation:"49 CFR 392.7" },
  { id:"DOC-005", module:"Vehicle",  label:"IRP Registration / Cab Card",        entity:"vehicle", priority:"High",     evidence:"Current cab card on vehicle",            alertDays:[90,60,30,7],     citation:"State/IRP" },
];

// ─────────────────────────────────────────────────────────────────────────────
// SEED DATA
// ─────────────────────────────────────────────────────────────────────────────
const SEED_DRIVERS  = [{ id:"d1", name:"Marcus T.", cdl:"A", status:"active" }, { id:"d2", name:"Sandra R.", cdl:"A", status:"active" }];
const SEED_VEHICLES = [{ id:"v1", unit:"T-101", year:2019, make:"Kenworth T680", eld:"KeepTruckin (Motive)" }, { id:"v2", unit:"T-102", year:2021, make:"Peterbilt 579", eld:"KeepTruckin (Motive)" }];

function seedItems() {
  const t = new Date();
  const add = n => { const d=new Date(t); d.setDate(d.getDate()+n); return d.toISOString().slice(0,10); };
  return [
    { id:"i1",  ruleId:"DQ-007", entityId:"d1", entityName:"Marcus T.",       label:"Medical Card (Verify Electronically)", dueDate:add(18),  docFile:null,             notes:"Verify at nationalregistry.fmcsa.dot.gov", naFlag:false },
    { id:"i2",  ruleId:"DQ-005", entityId:"d1", entityName:"Marcus T.",       label:"Annual Driving Record Check",          dueDate:add(-5),  docFile:null,             notes:"", naFlag:false },
    { id:"i3",  ruleId:"DA-006", entityId:"d1", entityName:"Marcus T.",       label:"Clearinghouse Check (Annual)",         dueDate:add(8),   docFile:null,             notes:"Register as EMPLOYER not driver", naFlag:false },
    { id:"i4",  ruleId:"DQ-006", entityId:"d1", entityName:"Marcus T.",       label:"Annual Driving Record Review Note",    dueDate:add(-5),  docFile:null,             notes:"", naFlag:false },
    { id:"i5",  ruleId:"DA-001", entityId:"d1", entityName:"Marcus T.",       label:"D&A Testing Program Enrolled",         dueDate:add(200), docFile:"TPA_2025.pdf",   notes:"National Consortium", naFlag:false },
    { id:"i6",  ruleId:"DA-002", entityId:"d1", entityName:"Marcus T.",       label:"Pre-Employment Drug Test Passed",      dueDate:add(500), docFile:"DrugTest.pdf",   notes:"", naFlag:false },
    { id:"i7",  ruleId:"DQ-001", entityId:"d1", entityName:"Marcus T.",       label:"Driver Paperwork Complete",            dueDate:add(500), docFile:"App_Marcus.pdf", notes:"", naFlag:false },
    { id:"i8",  ruleId:"DQ-003", entityId:"d1", entityName:"Marcus T.",       label:"Prior Employer Safety Check",          dueDate:add(500), docFile:null,             notes:"3-year employment history required", naFlag:false },
    { id:"i9",  ruleId:"DQ-007", entityId:"d2", entityName:"Sandra R.",       label:"Medical Card (Verify Electronically)", dueDate:add(95),  docFile:null,             notes:"", naFlag:false },
    { id:"i10", ruleId:"DQ-005", entityId:"d2", entityName:"Sandra R.",       label:"Annual Driving Record Check",          dueDate:add(60),  docFile:null,             notes:"", naFlag:false },
    { id:"i11", ruleId:"DA-006", entityId:"d2", entityName:"Sandra R.",       label:"Clearinghouse Check (Annual)",         dueDate:add(120), docFile:null,             notes:"", naFlag:false },
    { id:"i12", ruleId:"DQ-001", entityId:"d2", entityName:"Sandra R.",       label:"Driver Paperwork Complete",            dueDate:add(500), docFile:"App_Sandra.pdf", notes:"", naFlag:false },
    { id:"i13", ruleId:"DA-001", entityId:"d2", entityName:"Sandra R.",       label:"D&A Testing Program Enrolled",         dueDate:add(200), docFile:"TPA_2025.pdf",   notes:"", naFlag:false },
    { id:"i14", ruleId:"DQ-003", entityId:"d2", entityName:"Sandra R.",       label:"Prior Employer Safety Check",          dueDate:add(500), docFile:null,             notes:"", naFlag:false },
    { id:"i15", ruleId:"VM-010", entityId:"v1", entityName:"T-101",           label:"Annual Inspection",                    dueDate:add(-12), docFile:null,             notes:"", naFlag:false },
    { id:"i16", ruleId:"VM-001", entityId:"v1", entityName:"T-101",           label:"Maintenance Schedule on File",         dueDate:add(14),  docFile:null,             notes:"Oil change due", naFlag:false },
    { id:"i17", ruleId:"DOC-005",entityId:"v1", entityName:"T-101",           label:"IRP Registration / Cab Card",          dueDate:add(45),  docFile:null,             notes:"", naFlag:false },
    { id:"i18", ruleId:"ELD-001",entityId:"v1", entityName:"T-101",           label:"ELD Verified on FMCSA Approved List",  dueDate:add(25),  docFile:null,             notes:"KeepTruckin (Motive) — verify at eld.fmcsa.dot.gov", naFlag:false },
    { id:"i19", ruleId:"VM-010", entityId:"v2", entityName:"T-102",           label:"Annual Inspection",                    dueDate:add(45),  docFile:null,             notes:"", naFlag:false },
    { id:"i20", ruleId:"VM-001", entityId:"v2", entityName:"T-102",           label:"Maintenance Schedule on File",         dueDate:add(90),  docFile:null,             notes:"", naFlag:false },
    { id:"i21", ruleId:"DOC-005",entityId:"v2", entityName:"T-102",           label:"IRP Registration / Cab Card",          dueDate:add(120), docFile:null,             notes:"", naFlag:false },
    { id:"i22", ruleId:"ELD-001",entityId:"v2", entityName:"T-102",           label:"ELD Verified on FMCSA Approved List",  dueDate:add(25),  docFile:null,             notes:"KeepTruckin (Motive) — verify at eld.fmcsa.dot.gov", naFlag:false },
    { id:"i23", ruleId:"DOC-001",entityId:"co", entityName:"My Trucking Co.", label:"Insurance Certificate Current",        dueDate:add(22),  docFile:null,             notes:"", naFlag:false },
    { id:"i24", ruleId:"DOC-002",entityId:"co", entityName:"My Trucking Co.", label:"Operating Authority Active",           dueDate:add(300), docFile:"Auth.pdf",        notes:"MC # eliminated Oct 2025 — track USDOT only", naFlag:false },
    { id:"i25", ruleId:"GEN-001",entityId:"co", entityName:"My Trucking Co.", label:"MCS-150 Profile Current",              dueDate:add(280), docFile:null,             notes:"", naFlag:false },
    { id:"i26", ruleId:"DOC-004",entityId:"co", entityName:"My Trucking Co.", label:"IFTA Q3 Filing",                       dueDate:add(35),  docFile:null,             notes:"", naFlag:false },
    { id:"i27", ruleId:"UCR",    entityId:"co", entityName:"My Trucking Co.", label:"UCR Annual Registration",              dueDate:add(160), docFile:null,             notes:"", naFlag:false },
    { id:"i28", ruleId:"BOC3",   entityId:"co", entityName:"My Trucking Co.", label:"BOC-3 Process Agent Filing",           dueDate:add(400), docFile:"BOC3.pdf",        notes:"Filed — keep current", naFlag:false },
    { id:"i29", ruleId:"DOC-006",entityId:"co", entityName:"My Trucking Co.", label:"IRS Form 2290 / HVUT",                 dueDate:add(70),  docFile:null,             notes:"Due Aug 31 annually", naFlag:false },
    { id:"i30", ruleId:"DA-004", entityId:"co", entityName:"My Trucking Co.", label:"Supervisor Reasonable Suspicion Training",dueDate:add(400),docFile:null,           notes:"Complete before operating", naFlag:false },
  ];
}

// ─────────────────────────────────────────────────────────────────────────────
// STATUS ENGINE
// ─────────────────────────────────────────────────────────────────────────────
function getStatus(dueDate, naFlag) {
  if (naFlag) return "na";
  if (!dueDate) return "unknown";
  const today = new Date(); today.setHours(0,0,0,0);
  const diff = Math.ceil((new Date(dueDate) - today) / 86400000);
  if (diff < 0)   return "red";
  if (diff <= 7)  return "red";
  if (diff <= 90) return "yellow";
  return "green";
}
function daysLabel(d) {
  const today = new Date(); today.setHours(0,0,0,0);
  const diff = Math.ceil((new Date(d) - today) / 86400000);
  if (diff < 0)   return `${Math.abs(diff)}d overdue`;
  if (diff === 0) return "Due today";
  if (diff <= 7)  return `${diff}d — act now`;
  return `${diff} days`;
}
const SC = {
  green:   { label:"Good to Go",      color:"#16A34A", bg:"#F0FDF4", border:"#BBF7D0", emoji:"🟢" },
  yellow:  { label:"Needs Attention", color:"#D97706", bg:"#FFFBEB", border:"#FDE68A", emoji:"🟡" },
  red:     { label:"Do Not Dispatch", color:"#DC2626", bg:"#FEF2F2", border:"#FECACA", emoji:"🔴" },
  unknown: { label:"Answer Required", color:"#7C3AED", bg:"#F5F3FF", border:"#DDD6FE", emoji:"⚪" },
  na:      { label:"Not Applicable",  color:"#94A3B8", bg:"#F8FAFC", border:"#E2E8F0", emoji:"—" },
};

// ─────────────────────────────────────────────────────────────────────────────
// SAFER LOOKUP PANEL
// ─────────────────────────────────────────────────────────────────────────────
function SAFERLookup({ company, onDataLoaded }) {
  const [dotInput, setDotInput] = useState(company.dot || "");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const lookup = () => {
    if (!dotInput) return;
    setLoading(true); setError(null); setResult(null);
    // Simulate FMCSA API call — in production: fetch(`https://mobile.fmcsa.dot.gov/qc/services/carriers/${dotInput}?webKey=YOUR_KEY`)
    setTimeout(() => {
      if (dotInput === "1234567" || dotInput.length >= 5) {
        setResult(MOCK_SAFER_DATA);
        setLoading(false);
      } else {
        setError("DOT number not found. Please verify and try again.");
        setLoading(false);
      }
    }, 1400);
  };

  const apply = () => {
    if (!result) return;
    const mcs150Date = new Date(result.mcs150Date);
    mcs150Date.setFullYear(mcs150Date.getFullYear() + 2);
    onDataLoaded({
      name: result.legalName,
      dotStatus: result.dotStatus,
      authorityStatus: result.authorityStatus,
      opClass: result.operationClassification,
      carrierOp: result.carrierOperation,
      hm: result.hm,
      mcs150Date: result.mcs150Date,
      mcs150Due: mcs150Date.toISOString().slice(0,10),
      mcs150Mileage: result.mcs150Mileage,
      insuranceOnFile: result.insuranceOnFile,
      safetyRating: result.safetyRating,
      totalDrivers: result.totalDrivers,
      totalPowerUnits: result.totalPowerUnits,
      saferVerified: new Date().toISOString().slice(0,10),
    });
  };

  const statusColor = r => r?.dotStatus === "ACTIVE" ? "#16A34A" : "#DC2626";
  const authColor   = r => r?.authorityStatus === "ACTIVE" ? "#16A34A" : "#DC2626";

  return (
    <div style={{ background:"#fff", borderRadius:14, border:"1px solid #E2E8F0", overflow:"hidden", marginBottom:14 }}>
      <div style={{ background:"#0F1923", padding:"12px 16px", display:"flex", alignItems:"center", gap:10 }}>
        <span style={{ fontSize:18 }}>🔍</span>
        <div>
          <div style={{ color:"#fff", fontWeight:700, fontSize:14 }}>SAFER Data Lookup</div>
          <div style={{ color:"#64748B", fontSize:11 }}>Pulls live data from FMCSA public records by DOT #</div>
        </div>
        {company.saferVerified && <div style={{ marginLeft:"auto", background:"#F0FDF4", borderRadius:6, padding:"3px 8px", fontSize:10, color:"#16A34A", fontWeight:700 }}>✓ Verified {company.saferVerified}</div>}
      </div>
      <div style={{ padding:"14px 16px" }}>
        <div style={{ display:"flex", gap:8, marginBottom:12 }}>
          <input value={dotInput} onChange={e=>setDotInput(e.target.value.replace(/\D/g,""))}
            placeholder="Enter USDOT number" maxLength={8}
            style={{ flex:1, padding:"10px 12px", border:"1px solid #E2E8F0", borderRadius:8, fontSize:14, outline:"none", fontFamily:"inherit" }} />
          <button onClick={lookup} disabled={loading||!dotInput} style={{ background:"#0F1923", color:"#fff", border:"none", borderRadius:8, padding:"10px 16px", fontSize:13, fontWeight:700, cursor:"pointer", opacity:loading||!dotInput?0.5:1 }}>
            {loading ? "..." : "Look Up"}
          </button>
        </div>

        {loading && <div style={{ textAlign:"center", padding:"16px 0", color:"#64748B", fontSize:13 }}>Querying FMCSA records…</div>}
        {error && <div style={{ background:"#FEF2F2", border:"1px solid #FECACA", borderRadius:8, padding:"10px 12px", fontSize:12, color:"#DC2626" }}>{error}</div>}

        {result && (
          <div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginBottom:12 }}>
              {[
                { label:"Legal Name",              value:result.legalName },
                { label:"DOT Status",              value:result.dotStatus,              color:statusColor(result) },
                { label:"Authority Status",        value:result.authorityStatus,        color:authColor(result) },
                { label:"Operation Classification",value:result.operationClassification },
                { label:"Carrier Operation",       value:result.carrierOperation },
                { label:"Hazmat",                  value:result.hm==="Y"?"Yes":"No" },
                { label:"MCS-150 Last Filed",      value:result.mcs150Date },
                { label:"Mileage (last filing)",   value:Number(result.mcs150Mileage).toLocaleString()+" mi" },
                { label:"Insurance on File",       value:result.insuranceOnFile,        color:result.insuranceOnFile==="YES"?"#16A34A":"#DC2626" },
                { label:"Insurance Minimum",       value:result.insuranceRequired },
                { label:"Safety Rating",           value:result.safetyRating },
                { label:"Drivers / Power Units",   value:`${result.totalDrivers} / ${result.totalPowerUnits}` },
              ].map((row,i)=>(
                <div key={i} style={{ background:"#F8F9FB", borderRadius:8, padding:"8px 10px" }}>
                  <div style={{ fontSize:10, color:"#94A3B8", textTransform:"uppercase", fontWeight:600, letterSpacing:0.4, marginBottom:2 }}>{row.label}</div>
                  <div style={{ fontSize:12, fontWeight:700, color:row.color||"#0F1923" }}>{row.value}</div>
                </div>
              ))}
            </div>

            {result.dotStatus !== "ACTIVE" && (
              <div style={{ background:"#FEF2F2", border:"1px solid #FECACA", borderRadius:8, padding:"10px 12px", marginBottom:10, fontSize:12, color:"#DC2626", fontWeight:600 }}>
                ⚠️ DOT Status is NOT ACTIVE — you may not legally operate until this is resolved.
              </div>
            )}
            {result.insuranceOnFile !== "YES" && (
              <div style={{ background:"#FEF2F2", border:"1px solid #FECACA", borderRadius:8, padding:"10px 12px", marginBottom:10, fontSize:12, color:"#DC2626", fontWeight:600 }}>
                ⚠️ No insurance on file with FMCSA — contact your insurer to file MCS-90 immediately.
              </div>
            )}

            <div style={{ display:"flex", gap:8 }}>
              <a href={`https://safer.fmcsa.dot.gov/query.asp?query_type=queryCarrierSnapshot&query_param=USDOT&query_string=${dotInput}`}
                target="_blank" rel="noopener noreferrer"
                style={{ flex:1, background:"#F1F5F9", color:"#475569", border:"1px solid #E2E8F0", borderRadius:8, padding:"9px", fontSize:12, fontWeight:600, cursor:"pointer", textDecoration:"none", textAlign:"center" }}>
                View on SAFER →
              </a>
              <button onClick={apply} style={{ flex:2, background:"#16A34A", color:"#fff", border:"none", borderRadius:8, padding:"9px", fontSize:13, fontWeight:700, cursor:"pointer" }}>
                ✓ Apply to Company Profile
              </button>
            </div>
          </div>
        )}

        <div style={{ marginTop:10, fontSize:11, color:"#94A3B8", lineHeight:1.5 }}>
          In beta this pulls simulated data. In production, this calls the free FMCSA Query API (ai.fmcsa.dot.gov) and refreshes weekly automatically.
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// NEW ENTRANT AUDIT COUNTDOWN
// ─────────────────────────────────────────────────────────────────────────────
function NewEntrantCountdown({ authorityDate }) {
  if (!authorityDate) return null;
  const start  = new Date(authorityDate);
  const audit  = new Date(start); audit.setMonth(audit.getMonth()+10);
  const end18  = new Date(start); end18.setMonth(end18.getMonth()+18);
  const today  = new Date(); today.setHours(0,0,0,0);
  const daysToAudit = Math.ceil((audit - today) / 86400000);
  const daysTo18    = Math.ceil((end18 - today) / 86400000);
  const pct = Math.min(100, Math.max(0, Math.round(((today-start)/(end18-start))*100)));
  const color = daysToAudit < 60 ? "#DC2626" : daysToAudit < 120 ? "#D97706" : "#16A34A";

  return (
    <div style={{ background:"#0F1923", borderRadius:14, padding:"16px", marginBottom:14 }}>
      <div style={{ color:"#F59E0B", fontSize:10, fontWeight:700, textTransform:"uppercase", letterSpacing:1, marginBottom:8 }}>⏱ New Entrant Audit Window</div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-end", marginBottom:10 }}>
        <div>
          <div style={{ color:"#fff", fontSize:13, marginBottom:2 }}>Est. audit date</div>
          <div style={{ color, fontSize:20, fontWeight:800 }}>{audit.toISOString().slice(0,10)}</div>
          <div style={{ color:"#94A3B8", fontSize:11, marginTop:2 }}>
            {daysToAudit > 0 ? `${daysToAudit} days from now` : "Audit window has passed"}
          </div>
        </div>
        <div style={{ textAlign:"right" }}>
          <div style={{ color:"#64748B", fontSize:11 }}>18-mo period ends</div>
          <div style={{ color:"#94A3B8", fontSize:13, fontWeight:600 }}>{end18.toISOString().slice(0,10)}</div>
        </div>
      </div>
      <div style={{ height:6, background:"#1E2D3D", borderRadius:999, marginBottom:8 }}>
        <div style={{ height:"100%", width:`${pct}%`, background:color, borderRadius:999, transition:"width 0.5s" }} />
      </div>
      <div style={{ color:"#64748B", fontSize:11, lineHeight:1.5 }}>
        FMCSA audits new carriers within 12 months of authority. Make sure all 6 audit areas are green before your window opens. {daysToAudit < 90 && <span style={{ color:"#F87171", fontWeight:700 }}> Action required now.</span>}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ONBOARDING WIZARD
// ─────────────────────────────────────────────────────────────────────────────
function Onboarding({ onComplete }) {
  const [step, setStep] = useState(1);
  const [f, setF] = useState({ companyName:"", dot:"", opType:"", trucks:"1", drivers:"1", authorityDate:"", driverName:"", cdlClass:"A", unit:"", truckMake:"", eld:"" });
  const s = (k,v) => setF(p=>({...p,[k]:v}));
  const ok = { 1:f.companyName&&f.dot&&f.opType, 2:f.driverName, 3:f.unit&&f.truckMake };
  const steps = ["Your Company","First Driver","First Truck"];

  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(10,15,25,0.96)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:900, padding:16 }}>
      <div style={{ background:"#fff", borderRadius:24, width:"100%", maxWidth:400, maxHeight:"92vh", overflow:"auto", boxShadow:"0 32px 80px rgba(0,0,0,0.5)" }}>
        <div style={{ background:"#0F1923", padding:"24px 24px 20px", borderRadius:"24px 24px 0 0" }}>
          <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:18 }}>
            <div style={{ background:"#F59E0B", borderRadius:8, width:36, height:36, display:"flex", alignItems:"center", justifyContent:"center" }}><span style={{ fontSize:18 }}>🚛</span></div>
            <div>
              <div style={{ color:"#fff", fontWeight:800, fontSize:16 }}>DOT Ready</div>
              <div style={{ color:"#64748B", fontSize:11 }}>FMCSA Compliance — Built for Small Carriers</div>
            </div>
          </div>
          <div style={{ display:"flex", gap:6, alignItems:"center" }}>
            {steps.map((label,i)=>(
              <div key={i} style={{ display:"flex", alignItems:"center", gap:6, flex:i<2?1:"none" }}>
                <div style={{ width:26, height:26, borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, fontWeight:700, fontSize:12,
                  background:step>i+1?"#F59E0B":step===i+1?"#fff":"#1E2D3D",
                  color:step>i+1?"#0F1923":step===i+1?"#0F1923":"#475569" }}>{step>i+1?"✓":i+1}</div>
                <span style={{ color:step===i+1?"#fff":"#475569", fontSize:11, fontWeight:step===i+1?600:400, whiteSpace:"nowrap" }}>{label}</span>
                {i<2&&<div style={{ flex:1, height:1, background:step>i+1?"#F59E0B":"#1E2D3D" }} />}
              </div>
            ))}
          </div>
        </div>
        <div style={{ padding:"22px 22px 28px" }}>

          {step===1 && <>
            <h2 style={{ margin:"0 0 4px", fontSize:19, fontWeight:700 }}>Tell us about your company</h2>
            <p style={{ color:"#64748B", fontSize:13, margin:"0 0 18px", lineHeight:1.5 }}>We only show rules that apply to your operation type.</p>
            <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
              <div><Lbl>Company Name</Lbl><Inp placeholder="e.g. Martinez Logistics LLC" value={f.companyName} onChange={e=>s("companyName",e.target.value)} /></div>
              <div><Lbl>USDOT Number</Lbl><Inp placeholder="e.g. 1234567" value={f.dot} onChange={e=>s("dot",e.target.value.replace(/\D/g,""))} /></div>
              <div style={{ background:"#EFF6FF", border:"1px solid #BFDBFE", borderRadius:8, padding:"8px 12px", fontSize:12, color:"#1D4ED8" }}>
                ℹ️ MC numbers were eliminated in October 2025. Your USDOT number is now your sole federal identifier.
              </div>
              <div>
                <Lbl>Operation Type</Lbl>
                <div style={{ display:"flex", flexWrap:"wrap", gap:8, marginTop:2 }}>
                  {["Owner-Operator","Small Fleet (2–5)","For-Hire Interstate","Private Carrier"].map(o=>(
                    <button key={o} onClick={()=>s("opType",o)} style={{ padding:"8px 12px", borderRadius:8, fontSize:12, cursor:"pointer", fontWeight:f.opType===o?700:400,
                      background:f.opType===o?"#0F1923":"#F1F5F9", color:f.opType===o?"#fff":"#475569",
                      border:f.opType===o?"2px solid #F59E0B":"2px solid transparent" }}>{o}</button>
                  ))}
                </div>
              </div>
              <div style={{ display:"flex", gap:10 }}>
                <div style={{flex:1}}><Lbl>Trucks</Lbl><Inp type="number" min="1" max="10" value={f.trucks} onChange={e=>s("trucks",e.target.value)} /></div>
                <div style={{flex:1}}><Lbl>CDL Drivers</Lbl><Inp type="number" min="1" max="20" value={f.drivers} onChange={e=>s("drivers",e.target.value)} /></div>
              </div>
              <div><Lbl>Authority Active Since (for audit countdown)</Lbl><Inp type="date" value={f.authorityDate} onChange={e=>s("authorityDate",e.target.value)} /></div>
            </div>
          </>}

          {step===2 && <>
            <h2 style={{ margin:"0 0 4px", fontSize:19, fontWeight:700 }}>Add your first driver</h2>
            <p style={{ color:"#64748B", fontSize:13, margin:"0 0 14px", lineHeight:1.5 }}>We'll build their full compliance checklist automatically.</p>
            <div style={{ background:"#FFF7ED", border:"1px solid #FED7AA", borderRadius:10, padding:"10px 14px", marginBottom:14, fontSize:12, color:"#92400E" }}>
              💡 <strong>Owner-operator?</strong> Add yourself — you still need a Driver File for your own authority.
            </div>
            <div style={{ background:"#EFF6FF", border:"1px solid #BFDBFE", borderRadius:10, padding:"10px 14px", marginBottom:14, fontSize:12, color:"#1D4ED8" }}>
              ⚠️ <strong>Clearinghouse:</strong> Register at clearinghouse.fmcsa.dot.gov as an <strong>EMPLOYER</strong> — not a driver. Then designate a C/TPA before your first query.
            </div>
            <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
              <div><Lbl>Driver Full Name</Lbl><Inp placeholder="First and Last name" value={f.driverName} onChange={e=>s("driverName",e.target.value)} /></div>
              <div>
                <Lbl>CDL Class</Lbl>
                <div style={{ display:"flex", gap:8, marginTop:2 }}>
                  {["A","B","C","Non-CDL"].map(c=>(
                    <button key={c} onClick={()=>s("cdlClass",c)} style={{ flex:1, padding:"10px 0", borderRadius:8, fontSize:14, cursor:"pointer", fontWeight:f.cdlClass===c?700:400,
                      background:f.cdlClass===c?"#0F1923":"#F1F5F9", color:f.cdlClass===c?"#fff":"#475569",
                      border:f.cdlClass===c?"2px solid #F59E0B":"2px solid transparent" }}>{c}</button>
                  ))}
                </div>
              </div>
              <div style={{ background:"#F0FDF4", border:"1px solid #BBF7D0", borderRadius:10, padding:"10px 14px", fontSize:12, color:"#166534" }}>
                ✅ DOT Ready will create: Driver Paperwork · Driving History · Prior Employer Check · Medical Card · Drug Test · Clearinghouse Queries
              </div>
              <div style={{ background:"#FEF2F2", border:"1px solid #FECACA", borderRadius:10, padding:"10px 14px", fontSize:12, color:"#991B1B" }}>
                ⚠️ <strong>2026:</strong> Medical Cards are no longer verified by paper alone. After the exam, verify your driver appears in the FMCSA National Registry at nationalregistry.fmcsa.dot.gov
              </div>
            </div>
          </>}

          {step===3 && <>
            <h2 style={{ margin:"0 0 4px", fontSize:19, fontWeight:700 }}>Add your first truck</h2>
            <p style={{ color:"#64748B", fontSize:13, margin:"0 0 14px", lineHeight:1.5 }}>Each vehicle needs its own compliance file.</p>
            <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
              <div style={{ display:"flex", gap:10 }}>
                <div style={{flex:1}}><Lbl>Unit Number</Lbl><Inp placeholder="T-101" value={f.unit} onChange={e=>s("unit",e.target.value)} /></div>
                <div style={{flex:1}}><Lbl>Year</Lbl><Inp placeholder="2020" value={f.truckYear||""} onChange={e=>s("truckYear",e.target.value)} /></div>
              </div>
              <div><Lbl>Make / Model</Lbl><Inp placeholder="e.g. Kenworth T680" value={f.truckMake} onChange={e=>s("truckMake",e.target.value)} /></div>
              <div><Lbl>ELD Provider</Lbl><Inp placeholder="e.g. KeepTruckin (Motive)" value={f.eld} onChange={e=>s("eld",e.target.value)} /></div>
              <div style={{ background:"#FEF2F2", border:"1px solid #FECACA", borderRadius:10, padding:"10px 14px", fontSize:12, color:"#991B1B" }}>
                ⚠️ <strong>2026:</strong> Verify your ELD is still on the FMCSA approved list at eld.fmcsa.dot.gov. PSS ELD, Black Bear ELD, and RT ELD Plus were removed. Using a revoked ELD = immediate out-of-service.
              </div>
              <div style={{ background:"#F0FDF4", border:"1px solid #BBF7D0", borderRadius:10, padding:"10px 14px", fontSize:12, color:"#166534" }}>
                ✅ DOT Ready will track: Annual Inspection · Maintenance Schedule · ELD Verification · Defect Reports · IRP Registration
              </div>
            </div>
          </>}

          {step===4 && (
            <div style={{ textAlign:"center", padding:"8px 0" }}>
              <div style={{ fontSize:52, marginBottom:14 }}>🎉</div>
              <h2 style={{ fontSize:21, fontWeight:800, margin:"0 0 10px" }}>You're set up!</h2>
              <p style={{ color:"#64748B", fontSize:13, lineHeight:1.7, margin:"0 0 18px" }}>Start by completing the items below — they're the most common new entrant audit failures.</p>
              <div style={{ background:"#FFF7ED", border:"1px solid #FED7AA", borderRadius:12, padding:"14px 16px", textAlign:"left", marginBottom:18 }}>
                <div style={{ fontWeight:700, fontSize:13, color:"#92400E", marginBottom:10 }}>📋 Do These First:</div>
                {[
                  "1. Enroll in D&A Testing Consortium/TPA",
                  "2. File BOC-3 (required before you haul)",
                  "3. Complete Driver Files for all CDL drivers",
                  "4. Run Clearinghouse queries (register as EMPLOYER)",
                  "5. Verify medical status in FMCSA National Registry",
                  "6. Verify ELD is on FMCSA approved list",
                ].map((item,i)=>(
                  <div key={i} style={{ fontSize:12, color:"#78350F", lineHeight:2 }}>{item}</div>
                ))}
              </div>
              <div style={{ fontSize:11, color:"#94A3B8" }}>⚠️ DOT Ready is a tracking tool, not legal advice.</div>
            </div>
          )}

          <div style={{ display:"flex", justifyContent:step===1?"flex-end":"space-between", marginTop:20, gap:10 }}>
            {step>1&&step<4&&<BtnSec onClick={()=>setStep(s=>s-1)}>← Back</BtnSec>}
            {step<3&&<BtnPri disabled={!ok[step]} onClick={()=>{ if(ok[step]) setStep(s=>s+1); }}>Continue →</BtnPri>}
            {step===3&&<BtnPri onClick={()=>setStep(4)}>Finish Setup →</BtnPri>}
            {step===4&&<button style={{ ...BPS, width:"100%", padding:"14px", fontSize:16, borderRadius:12 }} onClick={()=>onComplete(f)}>Open My Dashboard →</button>}
          </div>
          {step<4&&<div style={{ textAlign:"center", marginTop:10 }}><button style={{ background:"none", border:"none", color:"#94A3B8", fontSize:12, cursor:"pointer" }} onClick={()=>onComplete(f)}>Skip — use demo data</button></div>}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// WHY THIS MATTERS DRAWER
// ─────────────────────────────────────────────────────────────────────────────
function WhyDrawer({ item, onClose, onUpdate, onMarkNA }) {
  const rule   = RULES.find(r=>r.id===item.ruleId);
  const kb     = KB[item.ruleId];
  const status = getStatus(item.dueDate, item.naFlag);
  const sc     = SC[status];
  const today  = new Date(); today.setHours(0,0,0,0);
  const diff   = item.dueDate ? Math.ceil((new Date(item.dueDate)-today)/86400000) : null;
  const is2026 = kb?.why?.includes("2026");

  return (
    <div style={{ position:"fixed", inset:0, zIndex:600, display:"flex", flexDirection:"column", justifyContent:"flex-end" }} onClick={onClose}>
      <div style={{ background:"rgba(0,0,0,0.55)", position:"absolute", inset:0 }} />
      <div onClick={e=>e.stopPropagation()} style={{ position:"relative", background:"#fff", borderRadius:"20px 20px 0 0", maxHeight:"88vh", overflow:"auto", paddingBottom:24 }}>
        <div style={{ display:"flex", justifyContent:"center", padding:"12px 0 0" }}>
          <div style={{ width:36, height:4, borderRadius:2, background:"#E2E8F0" }} />
        </div>
        <div style={{ padding:"14px 20px 16px", borderBottom:"1px solid #F1F5F9" }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
            <div style={{ flex:1, paddingRight:12 }}>
              {is2026 && <div style={{ background:"#FEF2F2", border:"1px solid #FECACA", borderRadius:6, padding:"3px 8px", fontSize:10, fontWeight:700, color:"#DC2626", marginBottom:6, display:"inline-block" }}>⚠️ 2026 UPDATE</div>}
              <div style={{ fontSize:11, fontWeight:700, color:sc.color, textTransform:"uppercase", letterSpacing:0.5, marginBottom:4 }}>{sc.emoji} {sc.label}</div>
              <div style={{ fontSize:18, fontWeight:800, color:"#0F1923", lineHeight:1.3 }}>{item.label}</div>
              <div style={{ fontSize:12, color:"#64748B", marginTop:3 }}>{item.entityName} · {rule?.citation}</div>
            </div>
            <button onClick={onClose} style={{ background:"none", border:"none", color:"#94A3B8", fontSize:22, cursor:"pointer", padding:0 }}>✕</button>
          </div>
          {diff!==null&&!item.naFlag&&(
            <div style={{ marginTop:12, background:sc.bg, border:`1px solid ${sc.border}`, borderRadius:10, padding:"10px 14px", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
              <div style={{ fontSize:15, fontWeight:800, color:sc.color }}>{daysLabel(item.dueDate)}</div>
              <div style={{ fontSize:12, color:"#64748B" }}>Due {item.dueDate}</div>
            </div>
          )}
        </div>
        <div style={{ padding:"18px 20px" }}>
          {kb ? (
            <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
              <KBBlock icon="💡" title="Why is this required?" bg="#FFF7ED" border="#FED7AA" textColor="#451A03">{kb.why}</KBBlock>
              <KBBlock icon="⚠️" title="What happens if I miss it?" bg="#FEF2F2" border="#FECACA" textColor="#450A0A">
                <div style={{ marginBottom:10 }}>{kb.whatHappens}</div>
                <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
                  <KBTag label="Fine Range" value={kb.penalty} color="#DC2626" />
                  <KBTag label="Audit Risk" value={kb.auditRisk} color="#D97706" />
                </div>
              </KBBlock>
              <KBBlock icon="✅" title="How do I complete this?" bg="#F0FDF4" border="#BBF7D0" textColor="#14532D">{kb.howTo}</KBBlock>
              <a href={kb.resource} target="_blank" rel="noopener noreferrer"
                style={{ display:"flex", alignItems:"center", gap:10, background:"#EFF6FF", border:"1px solid #BFDBFE", borderRadius:12, padding:"12px 16px", textDecoration:"none" }}>
                <span style={{ fontSize:20 }}>🔗</span>
                <div>
                  <div style={{ fontSize:13, fontWeight:700, color:"#1D4ED8" }}>{kb.resourceLabel}</div>
                  <div style={{ fontSize:11, color:"#3730A3" }}>Official FMCSA / government source</div>
                </div>
              </a>
              <div style={{ fontSize:11, color:"#94A3B8", lineHeight:1.6, padding:"10px 14px", background:"#F8F9FB", borderRadius:8 }}>
                ⚠️ Penalty ranges are general estimates. Not legal advice. Consult a compliance professional for guidance specific to your operation.
              </div>
            </div>
          ) : (
            <div style={{ color:"#64748B", fontSize:13, lineHeight:1.7 }}>
              <p>Refer to <strong>{rule?.citation}</strong> in the FMCSA regulations.</p>
              <a href="https://www.fmcsa.dot.gov/regulations" target="_blank" rel="noopener noreferrer" style={{ color:"#2563EB", fontWeight:600 }}>Browse FMCSA Regulations →</a>
            </div>
          )}
          {rule?.evidence && (
            <div style={{ marginTop:14, background:"#F8F9FB", border:"1px solid #E2E8F0", borderRadius:10, padding:"12px 14px" }}>
              <div style={{ fontSize:11, fontWeight:700, color:"#475569", textTransform:"uppercase", letterSpacing:0.5, marginBottom:4 }}>Document Required</div>
              <div style={{ fontSize:13, color:"#0F1923" }}>{rule.evidence}</div>
            </div>
          )}
        </div>
        <div style={{ padding:"0 20px", display:"flex", gap:8, flexDirection:"column" }}>
          <div style={{ display:"flex", gap:8 }}>
            <BtnSec onClick={onClose} style={{flex:1}}>Close</BtnSec>
            <BtnPri onClick={onUpdate} style={{flex:2}}>Update This Record →</BtnPri>
          </div>
          <button onClick={onMarkNA} style={{ width:"100%", background:"none", border:"1px solid #E2E8F0", borderRadius:10, padding:"9px", fontSize:12, color:item.naFlag?"#16A34A":"#94A3B8", cursor:"pointer" }}>
            {item.naFlag ? "↩ Mark as applicable again" : "This doesn't apply to my operation"}
          </button>
        </div>
      </div>
    </div>
  );
}

function KBBlock({ icon, title, bg, border, textColor, children }) {
  return (
    <div style={{ background:bg, border:`1px solid ${border}`, borderRadius:12, padding:"14px 16px" }}>
      <div style={{ fontWeight:700, fontSize:13, marginBottom:8 }}>{icon} {title}</div>
      <div style={{ fontSize:13, color:textColor, lineHeight:1.7, whiteSpace:"pre-line" }}>{children}</div>
    </div>
  );
}
function KBTag({ label, value, color }) {
  return (
    <div style={{ background:"#fff", border:`1px solid ${color}33`, borderRadius:8, padding:"5px 10px" }}>
      <div style={{ fontSize:10, color:"#94A3B8", textTransform:"uppercase", fontWeight:600, letterSpacing:0.5 }}>{label}</div>
      <div style={{ fontSize:12, fontWeight:700, color, marginTop:1 }}>{value}</div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// UPDATE MODAL
// ─────────────────────────────────────────────────────────────────────────────
function UpdateModal({ item, onSave, onClose }) {
  const [f, setF] = useState({...item});
  const rule = RULES.find(r=>r.id===item.ruleId);
  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.5)", display:"flex", alignItems:"flex-end", zIndex:700 }}>
      <div style={{ background:"#fff", borderRadius:"20px 20px 0 0", width:"100%", padding:"16px 20px 36px", maxHeight:"80vh", overflow:"auto" }}>
        <div style={{ display:"flex", justifyContent:"center", marginBottom:12 }}><div style={{ width:36, height:4, borderRadius:2, background:"#E2E8F0" }} /></div>
        <div style={{ fontWeight:700, fontSize:17, marginBottom:14 }}>Update Record</div>
        <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
          <div style={{ background:"#F8F9FB", borderRadius:8, padding:"9px 12px", fontSize:12, color:"#475569" }}><strong>{f.entityName}</strong> · {f.label} · {rule?.citation}</div>
          <div><Lbl>Due Date</Lbl><Inp type="date" value={f.dueDate} onChange={e=>setF(p=>({...p,dueDate:e.target.value}))} /></div>
          <div><Lbl>Document Reference</Lbl><Inp placeholder="e.g. MedCert_Verified_2025.pdf" value={f.docFile||""} onChange={e=>setF(p=>({...p,docFile:e.target.value||null}))} /></div>
          <div><Lbl>Notes</Lbl><textarea style={{ width:"100%", padding:"9px 12px", border:"1px solid #E2E8F0", borderRadius:8, fontSize:13, height:60, resize:"none", outline:"none", fontFamily:"inherit", boxSizing:"border-box" }} value={f.notes} onChange={e=>setF(p=>({...p,notes:e.target.value}))} placeholder="Vendor, contact, renewal notes…" /></div>
          {rule&&<div style={{ background:"#F0F9FF", border:"1px solid #BAE6FD", borderRadius:8, padding:"9px 12px", fontSize:12, color:"#0369A1" }}><strong>Alert windows:</strong> {rule.alertDays.length>0?rule.alertDays.join(" / ")+" days":"At event"} · <strong>Priority:</strong> {rule.priority}</div>}
          <div style={{ display:"flex", gap:10 }}>
            <BtnSec onClick={onClose} style={{flex:1}}>Cancel</BtnSec>
            <BtnPri onClick={()=>onSave(f)} style={{flex:2}}>Save Changes</BtnPri>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ADD DRIVER / ADD VEHICLE MODALS
// ─────────────────────────────────────────────────────────────────────────────
function AddDriverModal({ onAdd, onClose }) {
  const [f, setF] = useState({ name:"", cdl:"A" });
  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.5)", display:"flex", alignItems:"flex-end", zIndex:700 }}>
      <div style={{ background:"#fff", borderRadius:"20px 20px 0 0", width:"100%", padding:"16px 20px 36px" }}>
        <div style={{ display:"flex", justifyContent:"center", marginBottom:12 }}><div style={{ width:36, height:4, borderRadius:2, background:"#E2E8F0" }} /></div>
        <div style={{ fontWeight:700, fontSize:17, marginBottom:4 }}>Add Driver</div>
        <div style={{ fontSize:13, color:"#64748B", marginBottom:14 }}>Full compliance checklist created automatically.</div>
        <div style={{ background:"#EFF6FF", border:"1px solid #BFDBFE", borderRadius:8, padding:"9px 12px", fontSize:12, color:"#1D4ED8", marginBottom:14 }}>
          ⚠️ Register in Clearinghouse as an <strong>EMPLOYER</strong>, not a driver. Designate a C/TPA before running queries.
        </div>
        <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
          <div><Lbl>Driver Full Name</Lbl><Inp placeholder="First and Last name" value={f.name} onChange={e=>setF(p=>({...p,name:e.target.value}))} /></div>
          <div>
            <Lbl>CDL Class</Lbl>
            <div style={{ display:"flex", gap:8, marginTop:2 }}>
              {["A","B","C","Non-CDL"].map(c=>(
                <button key={c} onClick={()=>setF(p=>({...p,cdl:c}))} style={{ flex:1, padding:"10px 0", borderRadius:8, fontSize:13, cursor:"pointer", fontWeight:f.cdl===c?700:400,
                  background:f.cdl===c?"#0F1923":"#F1F5F9", color:f.cdl===c?"#fff":"#475569",
                  border:f.cdl===c?"2px solid #F59E0B":"2px solid transparent" }}>{c}</button>
              ))}
            </div>
          </div>
          <div style={{ display:"flex", gap:10, marginTop:4 }}>
            <BtnSec onClick={onClose} style={{flex:1}}>Cancel</BtnSec>
            <BtnPri onClick={()=>{ if(f.name) onAdd(f); }} disabled={!f.name} style={{flex:2}}>Add Driver</BtnPri>
          </div>
        </div>
      </div>
    </div>
  );
}

function AddVehicleModal({ onAdd, onClose }) {
  const [f, setF] = useState({ unit:"", make:"", year:"", eld:"" });
  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.5)", display:"flex", alignItems:"flex-end", zIndex:700 }}>
      <div style={{ background:"#fff", borderRadius:"20px 20px 0 0", width:"100%", padding:"16px 20px 36px" }}>
        <div style={{ display:"flex", justifyContent:"center", marginBottom:12 }}><div style={{ width:36, height:4, borderRadius:2, background:"#E2E8F0" }} /></div>
        <div style={{ fontWeight:700, fontSize:17, marginBottom:4 }}>Add Truck</div>
        <div style={{ fontSize:13, color:"#64748B", marginBottom:14 }}>Compliance checklist created automatically.</div>
        <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
          <div style={{ display:"flex", gap:10 }}>
            <div style={{flex:1}}><Lbl>Unit #</Lbl><Inp placeholder="T-103" value={f.unit} onChange={e=>setF(p=>({...p,unit:e.target.value}))} /></div>
            <div style={{flex:1}}><Lbl>Year</Lbl><Inp placeholder="2022" value={f.year} onChange={e=>setF(p=>({...p,year:e.target.value}))} /></div>
          </div>
          <div><Lbl>Make / Model</Lbl><Inp placeholder="e.g. Freightliner Cascadia" value={f.make} onChange={e=>setF(p=>({...p,make:e.target.value}))} /></div>
          <div><Lbl>ELD Provider</Lbl><Inp placeholder="e.g. KeepTruckin (Motive)" value={f.eld} onChange={e=>setF(p=>({...p,eld:e.target.value}))} /></div>
          <div style={{ background:"#FEF2F2", border:"1px solid #FECACA", borderRadius:8, padding:"9px 12px", fontSize:12, color:"#991B1B" }}>
            ⚠️ 2026: Verify ELD at eld.fmcsa.dot.gov before dispatch. Revoked ELDs = immediate out-of-service.
          </div>
          <div style={{ display:"flex", gap:10, marginTop:4 }}>
            <BtnSec onClick={onClose} style={{flex:1}}>Cancel</BtnSec>
            <BtnPri onClick={()=>{ if(f.unit&&f.make) onAdd(f); }} disabled={!f.unit||!f.make} style={{flex:2}}>Add Truck</BtnPri>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ACCIDENT / ROADSIDE / PRETRIP / DVIR MODALS (condensed but complete)
// ─────────────────────────────────────────────────────────────────────────────
function AccidentModal({ drivers, onClose, onSubmit }) {
  const [f, setF] = useState({ date:new Date().toISOString().slice(0,10), location:"", driver:drivers[0]?.name||"", fatalities:false, injuries:false, tow:false, hazmat:false, notes:"" });
  const s=(k,v)=>setF(p=>({...p,[k]:v}));
  return (
    <BottomSheet onClose={onClose}>
      <div style={{ background:"#FEF2F2", border:"1px solid #FECACA", borderRadius:10, padding:"10px 14px", marginBottom:14 }}>
        <div style={{ fontWeight:700, fontSize:13, color:"#DC2626", marginBottom:2 }}>🚨 Log Accident — 49 CFR 390.15</div>
        <div style={{ fontSize:12, color:"#7F1D1D" }}>Required within 24 hours. Keep for 3 years. Contact TPA immediately for post-accident testing.</div>
      </div>
      <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
        <div style={{ display:"flex", gap:10 }}>
          <div style={{flex:1}}><Lbl>Date</Lbl><Inp type="date" value={f.date} onChange={e=>s("date",e.target.value)} /></div>
          <div style={{flex:1}}><Lbl>Driver</Lbl>
            <select style={{ width:"100%", padding:"10px 12px", border:"1px solid #E2E8F0", borderRadius:8, fontSize:13, outline:"none", fontFamily:"inherit" }} value={f.driver} onChange={e=>s("driver",e.target.value)}>
              {drivers.map(d=><option key={d.id}>{d.name}</option>)}
            </select>
          </div>
        </div>
        <div><Lbl>Location</Lbl><Inp placeholder="e.g. I-35, San Antonio TX" value={f.location} onChange={e=>s("location",e.target.value)} /></div>
        <div>
          <Lbl>Criteria (check all that apply)</Lbl>
          {[["fatalities","Fatality occurred"],["injuries","Injury requiring off-scene medical treatment"],["tow","Vehicle disabled — tow required"],["hazmat","Hazardous material release"]].map(([key,label])=>(
            <label key={key} style={{ display:"flex", alignItems:"center", gap:10, cursor:"pointer", fontSize:13, marginTop:8 }}>
              <input type="checkbox" checked={f[key]} onChange={e=>s(key,e.target.checked)} style={{ width:18, height:18, accentColor:"#DC2626" }} />{label}
            </label>
          ))}
        </div>
        <div><Lbl>Notes / Police Report #</Lbl>
          <textarea style={{ width:"100%", padding:"9px 12px", border:"1px solid #E2E8F0", borderRadius:8, fontSize:13, height:60, resize:"none", outline:"none", fontFamily:"inherit", boxSizing:"border-box" }} value={f.notes} onChange={e=>s("notes",e.target.value)} />
        </div>
        <div style={{ display:"flex", gap:10 }}>
          <BtnSec onClick={onClose} style={{flex:1}}>Cancel</BtnSec>
          <button style={{ flex:2, background:"#DC2626", color:"#fff", border:"none", borderRadius:10, padding:"12px", fontSize:14, fontWeight:700, cursor:"pointer" }} onClick={()=>onSubmit(f)}>Log Accident</button>
        </div>
      </div>
    </BottomSheet>
  );
}

function RoadsideModal({ vehicles, onClose, onSubmit }) {
  const today = new Date().toISOString().slice(0,10);
  const [f, setF] = useState({ date:today, truck:vehicles[0]?.unit||"", report:"", violations:"", notes:"" });
  const s=(k,v)=>setF(p=>({...p,[k]:v}));
  const deadline = () => { const d=new Date(f.date); d.setDate(d.getDate()+15); return d.toISOString().slice(0,10); };
  return (
    <BottomSheet onClose={onClose}>
      <div style={{ background:"#FFFBEB", border:"1px solid #FDE68A", borderRadius:10, padding:"10px 14px", marginBottom:14 }}>
        <div style={{ fontWeight:700, fontSize:13, color:"#92400E" }}>📋 Got an Inspection Report? — 49 CFR 396.9</div>
        <div style={{ fontSize:12, color:"#78350F", marginTop:2 }}>Log it now to start your 15-day repair & certification clock.</div>
      </div>
      <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
        <div style={{ display:"flex", gap:10 }}>
          <div style={{flex:1}}><Lbl>Date</Lbl><Inp type="date" value={f.date} onChange={e=>s("date",e.target.value)} /></div>
          <div style={{flex:1}}><Lbl>Truck</Lbl>
            <select style={{ width:"100%", padding:"10px 12px", border:"1px solid #E2E8F0", borderRadius:8, fontSize:13, outline:"none", fontFamily:"inherit" }} value={f.truck} onChange={e=>s("truck",e.target.value)}>
              {vehicles.map(v=><option key={v.id}>{v.unit}</option>)}
            </select>
          </div>
        </div>
        <div><Lbl>Report Number</Lbl><Inp placeholder="From yellow inspection form" value={f.report} onChange={e=>s("report",e.target.value)} /></div>
        <div><Lbl>Violations Listed</Lbl>
          <textarea style={{ width:"100%", padding:"9px 12px", border:"1px solid #E2E8F0", borderRadius:8, fontSize:13, height:60, resize:"none", outline:"none", fontFamily:"inherit", boxSizing:"border-box" }} value={f.violations} onChange={e=>s("violations",e.target.value)} />
        </div>
        <div style={{ background:"#FEF2F2", border:"1px solid #FECACA", borderRadius:10, padding:"12px 14px", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          <div>
            <div style={{ fontSize:11, fontWeight:700, color:"#DC2626", textTransform:"uppercase" }}>15-Day Deadline</div>
            <div style={{ fontSize:20, fontWeight:800, color:"#DC2626", marginTop:2 }}>{deadline()}</div>
          </div>
          <div style={{ fontSize:12, color:"#7F1D1D", textAlign:"right" }}>Fix · Certify<br/>Return report</div>
        </div>
        <div style={{ display:"flex", gap:10 }}>
          <BtnSec onClick={onClose} style={{flex:1}}>Cancel</BtnSec>
          <BtnPri onClick={()=>onSubmit({...f,deadline:deadline()})} style={{flex:2}}>Start 15-Day Clock</BtnPri>
        </div>
      </div>
    </BottomSheet>
  );
}

function DVIRModal({ vehicles, onClose, onSubmit }) {
  const [truck, setTruck] = useState(vehicles[0]?.unit||"");
  const [defects, setDefects] = useState([]);
  const [note, setNote] = useState("");
  const OPTS=["Brake lights","Headlights","Tires","Brakes","Mirrors","Wipers","Horn","Steering","Fluid leak","Coupling","Emergency equipment","Other"];
  const tog=d=>setDefects(p=>p.includes(d)?p.filter(x=>x!==d):[...p,d]);
  return (
    <BottomSheet onClose={onClose}>
      <div style={{ fontSize:18, fontWeight:800, marginBottom:2 }}>End-of-Day Defect Report</div>
      <div style={{ fontSize:12, color:"#64748B", marginBottom:14 }}>49 CFR 396.11 — Required when defects are found</div>
      <div style={{ marginBottom:12 }}>
        <Lbl>Truck</Lbl>
        <div style={{ display:"flex", gap:8 }}>
          {vehicles.map(v=><button key={v.id} onClick={()=>setTruck(v.unit)} style={{ flex:1, padding:"10px", borderRadius:8, border:"none", cursor:"pointer", fontWeight:700, fontSize:13, background:truck===v.unit?"#0F1923":"#F1F5F9", color:truck===v.unit?"#fff":"#475569" }}>{v.unit}</button>)}
        </div>
      </div>
      <div style={{ marginBottom:12 }}>
        <Lbl>Defects Found</Lbl>
        <div style={{ display:"flex", flexWrap:"wrap", gap:8, marginTop:4 }}>
          {OPTS.map(d=><button key={d} onClick={()=>tog(d)} style={{ padding:"7px 11px", borderRadius:20, border:"none", cursor:"pointer", fontSize:12, background:defects.includes(d)?"#0F1923":"#F1F5F9", color:defects.includes(d)?"#fff":"#475569" }}>{d}</button>)}
        </div>
      </div>
      <div style={{ marginBottom:14 }}>
        <Lbl>Notes</Lbl>
        <textarea style={{ width:"100%", padding:"9px 12px", border:"1px solid #E2E8F0", borderRadius:8, fontSize:13, height:60, resize:"none", outline:"none", fontFamily:"inherit", boxSizing:"border-box" }} value={note} onChange={e=>setNote(e.target.value)} />
      </div>
      <div style={{ display:"flex", gap:10 }}>
        <BtnSec onClick={onClose} style={{flex:1}}>Cancel</BtnSec>
        <button style={{ flex:2, background:defects.length>0?"#DC2626":"#94A3B8", color:"#fff", border:"none", borderRadius:10, padding:"12px", fontSize:14, fontWeight:700, cursor:"pointer" }} onClick={()=>{ if(defects.length>0) onSubmit({truck,defects,note}); }}>Submit Defect Report</button>
      </div>
    </BottomSheet>
  );
}

function PreTripModal({ vehicles, onClose, onSubmit }) {
  const ITEMS=[["brakes","Service brakes & trailer connections"],["parking","Parking brake holds"],["steering","Steering — no excessive play"],["lights","All lights & reflectors"],["tires","Tires — tread depth, inflation"],["horn","Horn works"],["wipers","Wipers & washers"],["mirrors","Mirrors clean & adjusted"],["coupling","Coupling devices secure"],["emergency","Emergency equipment on board"],["fluids","Fuel & fluids — no leaks"]];
  const [checks, setChecks] = useState({});
  const [truck, setTruck] = useState(vehicles[0]?.unit||"");
  const [defectNote, setDefectNote] = useState("");
  const hasDefect = ITEMS.some(([k])=>checks[k]==="defect");
  const tog=key=>setChecks(p=>({...p,[key]:p[key]==="ok"?"defect":p[key]==="defect"?undefined:"ok"}));
  return (
    <BottomSheet onClose={onClose}>
      <div style={{ fontSize:18, fontWeight:800, marginBottom:2 }}>Pre-Trip Safety Check</div>
      <div style={{ fontSize:12, color:"#64748B", marginBottom:12 }}>49 CFR 392.7 — Required before every run · 2026: Driver Observed violations now a separate CSA category</div>
      <div style={{ marginBottom:12 }}>
        <Lbl>Truck</Lbl>
        <div style={{ display:"flex", gap:8 }}>
          {vehicles.map(v=><button key={v.id} onClick={()=>setTruck(v.unit)} style={{ flex:1, padding:"10px", borderRadius:8, border:"none", cursor:"pointer", fontWeight:700, fontSize:13, background:truck===v.unit?"#0F1923":"#F1F5F9", color:truck===v.unit?"#fff":"#475569" }}>{v.unit}</button>)}
        </div>
      </div>
      <div style={{ fontSize:11, fontWeight:700, color:"#64748B", textTransform:"uppercase", letterSpacing:0.5, marginBottom:8 }}>Tap: once = ✓ OK, twice = ⚠ Defect, three times = clear</div>
      <div style={{ display:"flex", flexDirection:"column", gap:6, marginBottom:12 }}>
        {ITEMS.map(([key,label])=>{
          const v=checks[key];
          return (
            <div key={key} onClick={()=>tog(key)} style={{ display:"flex", alignItems:"center", gap:10, background:v==="ok"?"#F0FDF4":v==="defect"?"#FEF2F2":"#F8F9FB", border:`1px solid ${v==="ok"?"#BBF7D0":v==="defect"?"#FECACA":"#E2E8F0"}`, borderRadius:10, padding:"10px 14px", cursor:"pointer" }}>
              <div style={{ width:28, height:28, borderRadius:"50%", flexShrink:0, display:"flex", alignItems:"center", justifyContent:"center", fontSize:14, background:v==="ok"?"#16A34A":v==="defect"?"#DC2626":"#E2E8F0", color:"#fff" }}>{v==="ok"?"✓":v==="defect"?"⚠":""}</div>
              <span style={{ fontSize:13, fontWeight:500, color:v==="defect"?"#DC2626":v==="ok"?"#15803D":"#374151" }}>{label}</span>
            </div>
          );
        })}
      </div>
      {hasDefect&&<div style={{ marginBottom:12 }}>
        <Lbl>Defect Notes (required)</Lbl>
        <textarea style={{ width:"100%", padding:"9px 12px", border:"1px solid #FECACA", borderRadius:8, fontSize:13, height:56, resize:"none", outline:"none", fontFamily:"inherit", boxSizing:"border-box" }} value={defectNote} onChange={e=>setDefectNote(e.target.value)} />
        <div style={{ fontSize:11, color:"#DC2626", marginTop:4 }}>⚠ Defects found — file a Defect Report tonight (49 CFR 396.11)</div>
      </div>}
      <div style={{ display:"flex", gap:10 }}>
        <BtnSec onClick={onClose} style={{flex:1}}>Cancel</BtnSec>
        <button style={{ flex:2, background:hasDefect?"#DC2626":"#16A34A", color:"#fff", border:"none", borderRadius:10, padding:"12px", fontSize:14, fontWeight:700, cursor:"pointer" }} onClick={()=>onSubmit({truck,checks,defectNote,hasDefect})}>
          {hasDefect?"Log Defects Found":"All Clear — Log Pre-Trip"}
        </button>
      </div>
    </BottomSheet>
  );
}

function BottomSheet({ onClose, children }) {
  return (
    <div style={{ position:"fixed", inset:0, zIndex:700, display:"flex", alignItems:"flex-end" }} onClick={onClose}>
      <div style={{ position:"absolute", inset:0, background:"rgba(0,0,0,0.6)" }} />
      <div onClick={e=>e.stopPropagation()} style={{ position:"relative", background:"#fff", borderRadius:"20px 20px 0 0", width:"100%", maxHeight:"90vh", overflow:"auto", padding:"16px 20px 36px" }}>
        <div style={{ display:"flex", justifyContent:"center", marginBottom:10 }}><div style={{ width:36, height:4, borderRadius:2, background:"#E2E8F0" }} /></div>
        {children}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// BILLING TAB
// ─────────────────────────────────────────────────────────────────────────────
function BillingTab({ showToast }) {
  const [billing, setBilling] = useState("monthly");
  const [subState, setSubState] = useState("trial");
  const [showForm, setShowForm] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [card, setCard] = useState({ name:"", number:"", expiry:"", cvc:"" });
  const MO=29, YR=249, SAVE=(MO*12)-YR;
  const activate = () => {
    if (!card.name||!card.number||!card.expiry||!card.cvc) return;
    setProcessing(true);
    setTimeout(()=>{ setProcessing(false); setSubState("active"); setShowForm(false); showToast("Subscription activated ✓"); },1800);
  };
  const fmtCard=v=>v.replace(/\D/g,"").slice(0,16).replace(/(.{4})/g,"$1 ").trim();
  const fmtExp=v=>{ const d=v.replace(/\D/g,"").slice(0,4); return d.length>2?d.slice(0,2)+"/"+d.slice(2):d; };
  return (
    <div style={{ padding:"20px 16px 100px" }}>
      <div style={{ fontSize:22, fontWeight:800, color:"#0F1923", marginBottom:4 }}>Plan & Billing</div>
      <div style={{ fontSize:13, color:"#64748B", marginBottom:18 }}>Manage your subscription. Cancel anytime — your data is always yours.</div>
      {subState==="trial"&&<div style={{ background:"linear-gradient(135deg,#0F1923,#1E3A5F)", borderRadius:16, padding:"20px", marginBottom:18 }}>
        <div style={{ color:"#F59E0B", fontWeight:700, fontSize:11, letterSpacing:1, textTransform:"uppercase", marginBottom:6 }}>FREE TRIAL ACTIVE</div>
        <div style={{ color:"#fff", fontSize:24, fontWeight:800 }}>11 days remaining</div>
        <div style={{ color:"#94A3B8", fontSize:12, marginTop:4 }}>No charge until your trial ends · Cancel anytime</div>
      </div>}
      {subState==="active"&&<div style={{ background:"#F0FDF4", border:"1px solid #BBF7D0", borderRadius:14, padding:"14px", marginBottom:18, display:"flex", alignItems:"center", gap:12 }}>
        <div style={{ width:38, height:38, borderRadius:"50%", background:"#16A34A", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}><span style={{ color:"#fff", fontSize:16 }}>✓</span></div>
        <div style={{ flex:1 }}>
          <div style={{ fontWeight:700, fontSize:14, color:"#15803D" }}>Subscription Active</div>
          <div style={{ fontSize:12, color:"#166534" }}>${billing==="monthly"?MO:YR}/{billing==="monthly"?"mo":"yr"} · Visa ···· 4242</div>
        </div>
        <button style={{ ...BPS2, fontSize:12, padding:"6px 10px" }} onClick={()=>{ setSubState("trial"); showToast("Subscription cancelled"); }}>Cancel</button>
      </div>}
      <div style={{ display:"flex", background:"#F1F5F9", borderRadius:10, padding:3, marginBottom:18 }}>
        {["monthly","annual"].map(b=>(
          <button key={b} onClick={()=>setBilling(b)} style={{ flex:1, padding:"9px", borderRadius:8, border:"none", cursor:"pointer", fontWeight:600, fontSize:13, background:billing===b?"#0F1923":"transparent", color:billing===b?"#fff":"#64748B" }}>
            {b==="monthly"?"Monthly":"Annual"}{b==="annual"&&<span style={{ marginLeft:6, background:"#F59E0B", color:"#0F1923", borderRadius:4, padding:"1px 5px", fontSize:10, fontWeight:700 }}>SAVE ${SAVE}</span>}
          </button>
        ))}
      </div>
      <div style={{ border:"2px solid #0F1923", borderRadius:16, padding:"18px", marginBottom:18, position:"relative" }}>
        <div style={{ position:"absolute", top:-11, left:16, background:"#F59E0B", color:"#0F1923", fontWeight:700, fontSize:11, padding:"2px 10px", borderRadius:20 }}>MOST POPULAR</div>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:14 }}>
          <div><div style={{ fontWeight:800, fontSize:18 }}>DOT Ready</div><div style={{ color:"#64748B", fontSize:12, marginTop:2 }}>Everything you need. Nothing you don't.</div></div>
          <div style={{ textAlign:"right" }}>
            <div style={{ fontSize:30, fontWeight:800 }}>${billing==="monthly"?MO:Math.round(YR/12)}<span style={{ fontSize:12, color:"#64748B", fontWeight:400 }}>/mo</span></div>
            {billing==="annual"&&<div style={{ fontSize:11, color:"#16A34A", fontWeight:600 }}>Billed ${YR}/year</div>}
          </div>
        </div>
        {["All 2026 FMCSA requirements covered","\"Why This Matters\" on every rule — updated for 2026","SAFER data lookup by USDOT #","New entrant audit countdown","Alerts at 7/30/60/90/180 days","ELD verification reminders","Accident register & roadside inspection tools","Up to 10 drivers & 10 vehicles","Email support"].map(feat=>(
          <div key={feat} style={{ display:"flex", gap:8, alignItems:"flex-start", fontSize:13, color:"#374151", marginBottom:7 }}>
            <span style={{ color:"#16A34A", fontWeight:700, flexShrink:0, marginTop:1 }}>✓</span>{feat}
          </div>
        ))}
        <div style={{ background:"#FFF7ED", borderLeft:"3px solid #F59E0B", padding:"8px 12px", margin:"12px 0", fontSize:12, color:"#92400E" }}>
          💡 Less than one tank of DEF fluid per month — one avoided fine pays for years of coverage.
        </div>
        {subState==="trial"&&!showForm&&<button style={{ ...BPS, width:"100%", padding:"13px", fontSize:15, borderRadius:12 }} onClick={()=>setShowForm(true)}>Start Subscription</button>}
        {subState==="active"&&<div style={{ textAlign:"center", fontSize:13, color:"#16A34A", fontWeight:700, padding:"8px 0" }}>✓ You're on this plan</div>}
      </div>
      {showForm&&subState!=="active"&&(
        <div style={{ background:"#fff", borderRadius:14, border:"1px solid #E2E8F0", padding:"16px", marginBottom:18 }}>
          <div style={{ fontWeight:700, fontSize:14, marginBottom:4 }}>Payment Details</div>
          <div style={{ fontSize:12, color:"#64748B", marginBottom:14 }}>Secured by Stripe · Charged after trial ends.</div>
          <div style={{ display:"flex", alignItems:"center", gap:8, background:"#F0FDF4", border:"1px solid #BBF7D0", borderRadius:8, padding:"7px 12px", marginBottom:12, width:"fit-content" }}>
            <span>🔒</span><span style={{ fontSize:12, fontWeight:600, color:"#15803D" }}>256-bit SSL · Powered by Stripe</span>
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
            <div><Lbl>Name on Card</Lbl><Inp placeholder="Full name" value={card.name} onChange={e=>setCard(p=>({...p,name:e.target.value}))} /></div>
            <div><Lbl>Card Number</Lbl><Inp placeholder="1234 5678 9012 3456" value={card.number} onChange={e=>setCard(p=>({...p,number:fmtCard(e.target.value)}))} maxLength={19} /></div>
            <div style={{ display:"flex", gap:10 }}>
              <div style={{flex:1}}><Lbl>Expiry</Lbl><Inp placeholder="MM/YY" value={card.expiry} onChange={e=>setCard(p=>({...p,expiry:fmtExp(e.target.value)}))} maxLength={5} /></div>
              <div style={{flex:1}}><Lbl>CVC</Lbl><Inp placeholder="123" value={card.cvc} onChange={e=>setCard(p=>({...p,cvc:e.target.value.replace(/\D/g,"").slice(0,4)}))} maxLength={4} /></div>
            </div>
            <div style={{ background:"#FFFBEB", border:"1px solid #FED7AA", borderRadius:8, padding:"8px 12px", fontSize:12, color:"#92400E" }}>⏱ No charge until trial ends. Cancel anytime before then.</div>
            <div style={{ display:"flex", gap:10 }}>
              <BtnSec onClick={()=>setShowForm(false)} style={{flex:1}}>Cancel</BtnSec>
              <button style={{ flex:2, background:processing?"#475569":"#0F1923", color:"#fff", border:"none", borderRadius:10, padding:"12px", fontSize:14, fontWeight:700, cursor:"pointer" }} onClick={activate}>
                {processing?"Processing…":`Activate — $${billing==="monthly"?MO:YR}/${billing==="monthly"?"mo":"yr"}`}
              </button>
            </div>
          </div>
        </div>
      )}
      <div style={{ background:"#F8F9FB", borderRadius:14, border:"1px solid #E2E8F0", padding:"14px" }}>
        <div style={{ fontWeight:700, fontSize:13, marginBottom:12 }}>Common Questions</div>
        {[
          { q:"Is this a real charge right now?", a:"No — beta preview. Stripe integration coming soon. No card info is stored." },
          { q:"What happens to my data if I cancel?", a:"Records never deleted. Account moves to read-only for 90 days." },
          { q:"Can I switch monthly to annual?", a:"Yes anytime. We prorate the difference and credit your next cycle." },
        ].map((item,i)=>(
          <div key={i} style={{ marginBottom:10, paddingBottom:10, borderBottom:i<2?"1px solid #E2E8F0":"none" }}>
            <div style={{ fontWeight:600, fontSize:13, marginBottom:3 }}>{item.q}</div>
            <div style={{ fontSize:12, color:"#64748B", lineHeight:1.6 }}>{item.a}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// COMPANY PROFILE TAB
// ─────────────────────────────────────────────────────────────────────────────
function CompanyProfile({ company, setCompany, companyItems, openDrawer, showToast, setTab }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({...company});
  const sf=(k,v)=>setForm(p=>({...p,[k]:v}));
  const save=()=>{ setCompany(form); setEditing(false); showToast("Company profile saved ✓"); };
  const ac=company.dotStatus==="ACTIVE"?"#16A34A":"#DC2626";
  const ab=company.dotStatus==="ACTIVE"?"#F0FDF4":"#FEF2F2";
  const cs=companyItems.some(i=>getStatus(i.dueDate,i.naFlag)==="red")?"red":companyItems.some(i=>getStatus(i.dueDate,i.naFlag)==="yellow")?"yellow":"green";

  return (
    <div style={{ paddingBottom:100 }}>
      <div style={{ background:"#0F1923", padding:"16px 18px 20px" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:14 }}>
          <div>
            <div style={{ color:"#F59E0B", fontSize:10, fontWeight:700, letterSpacing:1, textTransform:"uppercase", marginBottom:4 }}>Company Profile</div>
            <div style={{ color:"#fff", fontSize:20, fontWeight:800, lineHeight:1.2 }}>{company.name}</div>
            <div style={{ color:"#64748B", fontSize:12, marginTop:3 }}>{company.opType||"Owner-Operator"}</div>
          </div>
          <button onClick={()=>{ setForm({...company}); setEditing(!editing); }} style={{ background:editing?"#DC2626":"#F59E0B", color:"#0F1923", border:"none", borderRadius:8, padding:"7px 14px", fontSize:12, fontWeight:700, cursor:"pointer" }}>
            {editing?"Cancel":"✏️ Edit"}
          </button>
        </div>

        {/* SAFER-verified status bar */}
        <div style={{ background:ab, border:`1px solid ${ac}33`, borderRadius:10, padding:"10px 14px", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          <div>
            <div style={{ fontSize:10, fontWeight:700, color:"#64748B", textTransform:"uppercase", letterSpacing:0.5 }}>DOT Status {company.saferVerified&&<span style={{ color:"#16A34A" }}>· Verified {company.saferVerified}</span>}</div>
            <div style={{ fontSize:16, fontWeight:800, color:ac, marginTop:2 }}>{company.dotStatus||"Unknown"}</div>
          </div>
          <div style={{ textAlign:"right" }}>
            <div style={{ fontSize:10, color:"#64748B", textTransform:"uppercase" }}>Authority</div>
            <div style={{ fontSize:14, fontWeight:700, color:company.authorityStatus==="ACTIVE"?"#16A34A":"#DC2626" }}>{company.authorityStatus||"—"}</div>
          </div>
        </div>
      </div>

      <div style={{ padding:"14px 16px 0" }}>
        {/* New Entrant Countdown */}
        {company.authorityDate && <NewEntrantCountdown authorityDate={company.authorityDate} />}

        {/* Compliance health */}
        <div style={{ background:SC[cs].bg, border:`1px solid ${SC[cs].border}`, borderRadius:12, padding:"12px 16px", marginBottom:14, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          <div>
            <div style={{ fontSize:11, fontWeight:700, color:SC[cs].color, textTransform:"uppercase", letterSpacing:0.5 }}>Company Compliance</div>
            <div style={{ fontSize:14, fontWeight:700, color:SC[cs].color, marginTop:2 }}>{SC[cs].emoji} {SC[cs].label}</div>
          </div>
          <button onClick={()=>setTab("docs")} style={{ background:"#0F1923", color:"#fff", border:"none", borderRadius:8, padding:"7px 12px", fontSize:11, fontWeight:700, cursor:"pointer" }}>View Docs →</button>
        </div>

        {/* SAFER Lookup */}
        <SAFERLookup company={company} onDataLoaded={data=>{ setCompany(p=>({...p,...data})); showToast("SAFER data applied to company profile ✓"); }} />

        {!editing ? (
          <>
            <PSection title="🏢 Identity & Registration">
              <IRow label="Legal Name"            value={company.name} />
              <IRow label="USDOT Number"          value={company.dot} mono />
              <IRow label="MC Number"             value="Eliminated Oct 2025" color="#94A3B8" />
              <IRow label="Operation Type"        value={company.opType} />
              <IRow label="Operation Class"       value={company.opClass} />
              <IRow label="Carrier Operation"     value={company.carrierOp} />
              <IRow label="Hazmat"                value={company.hm==="Y"?"Yes":"No — standard freight"} />
              <IRow label="Base State"            value={company.state} />
            </PSection>
            <PSection title="📊 SAFER Status">
              <IRow label="DOT Status"            value={company.dotStatus||"—"}     color={company.dotStatus==="ACTIVE"?"#16A34A":"#DC2626"} />
              <IRow label="Authority Status"      value={company.authorityStatus||"—"} color={company.authorityStatus==="ACTIVE"?"#16A34A":"#DC2626"} />
              <IRow label="Insurance on File"     value={company.insuranceOnFile||"—"} color={company.insuranceOnFile==="YES"?"#16A34A":"#DC2626"} />
              <IRow label="Insurance Minimum"     value={company.insuranceRequired||"$750,000"} />
              <IRow label="Safety Rating"         value={company.safetyRating||"None (New Entrant)"} />
              <IRow label="MCS-150 Last Filed"    value={company.mcs150Date||"—"} />
              <IRow label="MCS-150 Next Due"      value={company.mcs150Due||"—"} />
              <IRow label="Mileage (last fil
