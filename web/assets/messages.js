/* English and Tamil text for each finding. Tamil should be reviewed by a native speaker before wider release. */
(function (root, factory) { if (typeof module === "object" && module.exports) module.exports = factory(); else root.KFSMSG = factory(); })(this, function () {
const inr = x => Number(x).toLocaleString("en-IN", { maximumFractionDigits: 2 });
const M = {
  APR_MISSING: { en: () => "The KFS does not state an APR. RBI requires the APR and its computation sheet to be shown.", ta: () => "KFS-ல் APR குறிப்பிடப்படவில்லை. APR மற்றும் அதன் கணக்கீட்டுத் தாள் காட்டப்பட வேண்டும் என்று RBI கூறுகிறது.",
    qen: "Please give me the APR and its computation sheet in writing.", qta: "APR மற்றும் அதன் கணக்கீட்டுத் தாளை எழுத்துப்பூர்வமாக வழங்குங்கள்." },
  APR_MISMATCH: { en: p => `The APR shown (${p.stated}%) does not match the ${p.nominal}% (or ${p.effective}% effective) we calculate from the money you receive and the instalments you pay.`,
    ta: p => `காட்டப்பட்ட APR (${p.stated}%), நீங்கள் பெறும் தொகை மற்றும் செலுத்தும் தவணைகளின் அடிப்படையில் நாங்கள் கணக்கிட்ட ${p.nominal}% (அல்லது ${p.effective}% effective) உடன் பொருந்தவில்லை.`,
    qen: "How exactly was the APR calculated, and which charges does it include?", qta: "APR எவ்வாறு கணக்கிடப்பட்டது, அதில் எந்தக் கட்டணங்கள் சேர்க்கப்பட்டுள்ளன?" },
  RATE_EMI_INCONSISTENT: { en: p => `The EMI implies about ${p.implied}% a year on the reducing balance, not the ${p.stated}% shown. This happens when interest is charged on the original amount (a flat rate).`,
    ta: p => `EMI-யின்படி குறையும் இருப்புத் தொகையின் மீதான வட்டி ஆண்டுக்கு சுமார் ${p.implied}% ஆகிறது; காட்டப்பட்ட ${p.stated}% அல்ல. அசல் தொகையின் மீது (flat rate) வட்டி போடப்படும்போது இவ்வாறு நிகழும்.`,
    qen: "Is the interest charged on the reducing balance or on the original amount?", qta: "வட்டி குறையும் இருப்புத் தொகையின் மீதா அல்லது அசல் தொகையின் மீதா?" },
  HEADLINE_GAP: { en: p => `Your real yearly cost is about ${p.apr}%, against a headline interest rate of ${p.rate}%. The difference comes from fees and charges paid upfront.`,
    ta: p => `உங்கள் உண்மையான ஆண்டுச் செலவு சுமார் ${p.apr}%; அறிவிக்கப்பட்ட வட்டி ${p.rate}%. முன்கூட்டியே செலுத்தும் கட்டணங்களே இந்த வேறுபாட்டுக்குக் காரணம்.` },
  NET_MISMATCH: { en: p => `A difference of ₹${inr(p.gap)} is not explained: the amount you receive plus the listed charges does not equal the sanctioned amount. RBI says charges not shown in the KFS cannot be levied without your explicit consent.`,
    ta: p => `₹${inr(p.gap)} வேறுபாடு விளக்கப்படவில்லை: நீங்கள் பெறும் தொகையும் பட்டியலிடப்பட்ட கட்டணங்களும் சேர்ந்து அனுமதிக்கப்பட்ட தொகைக்குச் சமமாகவில்லை. KFS-ல் காட்டப்படாத கட்டணங்களை உங்கள் வெளிப்படையான ஒப்புதல் இல்லாமல் வசூலிக்கக் கூடாது என்று RBI கூறுகிறது.`,
    qen: "What is this deduction for? Please list it in the KFS.", qta: "இந்தப் பிடித்தம் எதற்காக? அதை KFS-ல் பட்டியலிடுங்கள்." },
  GST_CHECK: { en: p => `GST on fees is ₹${inr(p.gst)}; at ${p.rate}% it would be about ₹${inr(p.expected)}.`, ta: p => `கட்டணங்களின் மீதான GST ₹${inr(p.gst)}; ${p.rate}% என்றால் சுமார் ₹${inr(p.expected)} ஆக இருக்க வேண்டும்.`,
    qen: "Please show how the GST was calculated.", qta: "GST எவ்வாறு கணக்கிடப்பட்டது என்பதைக் காட்டுங்கள்." },
  TOTAL_INTEREST_MISMATCH: { en: p => `Total interest shown is ₹${inr(p.stated)}; the EMI and tenure imply about ₹${inr(p.expected)}.`, ta: p => `காட்டப்பட்ட மொத்த வட்டி ₹${inr(p.stated)}; EMI மற்றும் கால அளவின்படி சுமார் ₹${inr(p.expected)} ஆகிறது.`,
    qen: "Please explain how total interest was calculated.", qta: "மொத்த வட்டி எவ்வாறு கணக்கிடப்பட்டது என்பதை விளக்குங்கள்." },
  SCHEDULE_ROW_MISMATCH: { en: p => `Row ${p.row} of the repayment schedule does not match what we calculate from the loan amount, rate and EMI.`, ta: p => `திருப்பிச் செலுத்தும் அட்டவணையின் ${p.row}-வது வரிசை, கடன் தொகை, வட்டி மற்றும் EMI-யிலிருந்து நாங்கள் கணக்கிடுவதுடன் பொருந்தவில்லை.`,
    qen: "Please explain the figures in that row of the schedule.", qta: "அட்டவணையின் அந்த வரிசையிலுள்ள எண்களை விளக்குங்கள்." },
  SCHEDULE_LENGTH_MISMATCH: { en: p => `The schedule has ${p.rows} instalments but the tenure is ${p.tenure} months.`, ta: p => `அட்டவணையில் ${p.rows} தவணைகள் உள்ளன; கால அளவு ${p.tenure} மாதங்கள்.` },
  SCHEDULE_MISSING: { en: () => "No repayment (amortisation) schedule was found. RBI requires one in the KFS.", ta: () => "திருப்பிச் செலுத்தும் (amortisation) அட்டவணை காணப்படவில்லை. KFS-ல் அது இருக்க வேண்டும் என்று RBI கூறுகிறது.",
    qen: "Please give me the full repayment schedule.", qta: "முழு திருப்பிச் செலுத்தும் அட்டவணையை வழங்குங்கள்." },
  PROPOSAL_NO_MISSING: { en: () => "No unique proposal number was found on the KFS.", ta: () => "KFS-ல் தனித்துவமான proposal எண் காணப்படவில்லை." },
  VALIDITY_SHORT: { en: p => `The KFS is valid for ${p.days} working day(s). RBI requires at least 3 for loans of 7 days or more.`, ta: p => `KFS ${p.days} வேலை நாள்(கள்) மட்டுமே செல்லுபடியாகும். 7 நாட்கள் அல்லது அதற்கு மேற்பட்ட கடன்களுக்கு குறைந்தது 3 நாட்கள் தேவை என்று RBI கூறுகிறது.` },
  COOLING_OFF_MISSING: { en: () => "For digital loans you must be able to exit by repaying the principal and the proportionate APR within a cooling-off period of at least one day. None was found.", ta: () => "டிஜிட்டல் கடன்களில், குறைந்தது ஒரு நாள் cooling-off காலத்திற்குள் அசலையும் விகிதாசார APR-ஐயும் செலுத்தி வெளியேற முடிய வேண்டும். அது குறிப்பிடப்படவில்லை.",
    qen: "What is the cooling-off period, and what exactly would I pay to exit?", qta: "Cooling-off காலம் எவ்வளவு, வெளியேற நான் சரியாக என்ன செலுத்த வேண்டும்?" },
  THIRD_PARTY_NOT_SEPARATE: { en: () => "Insurance and other third-party charges must be shown separately and included in the APR.", ta: () => "காப்பீடு போன்ற மூன்றாம் தரப்புக் கட்டணங்கள் தனியாகக் காட்டப்பட்டு APR-ல் சேர்க்கப்பட வேண்டும்." },
  UNSUPPORTED_STRUCTURE: { en: () => "This loan structure (not equal instalments) is not supported yet, so the rate checks were skipped.", ta: () => "இந்தக் கடன் அமைப்பு (சம தவணைகள் அல்ல) இன்னும் ஆதரிக்கப்படவில்லை; எனவே விகிதச் சோதனைகள் தவிர்க்கப்பட்டன." },
  LOW_DATA: { en: () => "Not enough details to run the rate checks. We need the loan amount, tenure, EMI and the amount you receive.", ta: () => "விகிதச் சோதனைகளுக்குப் போதிய விவரங்கள் இல்லை. கடன் தொகை, கால அளவு, EMI மற்றும் நீங்கள் பெறும் தொகை தேவை." }
};
const CHECKS = { proposal: ["Unique proposal number", "தனித்துவமான proposal எண்"], validity: ["KFS valid for at least 3 working days", "KFS குறைந்தது 3 வேலை நாட்கள் செல்லுபடியாகும்"], apr: ["APR stated", "APR குறிப்பிடப்பட்டுள்ளது"], schedule: ["Repayment schedule included", "திருப்பிச் செலுத்தும் அட்டவணை உள்ளது"], thirdParty: ["Insurance shown separately", "காப்பீடு தனியாகக் காட்டப்பட்டுள்ளது"], cooling: ["Cooling-off period (digital loans)", "Cooling-off காலம் (டிஜிட்டல் கடன்கள்)"] };
const DISCLAIMER = { en: "This is an aid, not financial or legal advice. It checks the numbers on the document. It does not check whether the lender is regulated or the loan suits you.", ta: "இது ஒரு உதவிக் கருவி மட்டுமே; நிதி அல்லது சட்ட ஆலோசனை அல்ல. ஆவணத்திலுள்ள எண்களை மட்டுமே சரிபார்க்கிறது. கடன் வழங்குநர் ஒழுங்குமுறைக்கு உட்பட்டவரா அல்லது கடன் உங்களுக்குப் பொருந்துமா என்பதைச் சரிபார்க்காது." };
const compareText = (C, lang) => { const ta = lang === "ta", out = [], R = C.rows, b = C.best;
  if (b.apr != null) { const others = R.filter((_, i) => i !== b.apr && R[i].apr != null).sort((x, y) => x.apr - y.apr), o = others[0], w = R[b.apr];
    out.push(ta ? `${w.name} சலுகையில் கணக்கிட்ட APR மிகக் குறைவு (${w.apr}%); ${o.name}-ஐ விட ${(o.apr - w.apr).toFixed(2)} புள்ளிகள் குறைவு.` : `${w.name} has the lowest calculated APR (${w.apr}%), ${(o.apr - w.apr).toFixed(2)} points below ${o.name}.`); }
  if (C.similar && b.cost != null) out.push(ta ? `${R[b.cost].name} சலுகையில் கடன் வாங்கும் மொத்தச் செலவு மிகக் குறைவு (₹${inr(R[b.cost].cost)}).` : `${R[b.cost].name} has the lowest total cost of borrowing (₹${inr(R[b.cost].cost)}).`);
  else out.push(ta ? "தொகை அல்லது கால அளவு வேறுபடுவதால், மொத்தச் செலவை அல்ல, APR-ஐ ஒப்பிடுங்கள்." : "Amounts or tenures differ, so compare the APR, not the total cost.");
  for (const r of R) if (r.high) out.push(ta ? `${r.name} சலுகையில் ${r.high} தீவிரச் சிக்கல்(கள்) உள்ளன; ஒப்பிடும் முன் அதன் அறிக்கையைப் படியுங்கள்.` : `${r.name} has ${r.high} serious issue${r.high > 1 ? "s" : ""}. Read its report before relying on its numbers.`);
  return out; };
const describe = (flag, lang) => { const m = M[flag.id]; return { text: m[lang](flag.p), question: lang === "ta" ? m.qta : m.qen }; };
return { compareText, describe, CHECKS, DISCLAIMER, inr };
});
