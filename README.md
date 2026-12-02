# KFSCheck

Checks whether the APR on a loan's Key Facts Statement (KFS) matches the numbers, and tells you what to ask the lender, in English and Tamil. It is an aid, not financial or legal advice.

## What it does
1. **Add a KFS:** try a built-in sample, enter the numbers manually, paste text, or upload a photo or PDF.
2. **Confirm the values:** extracted fields that were hard to read are marked "Check this". The checks only run after you confirm every value, because document reading can misread numbers.
3. **Get a report:** recomputed APR (nominal and effective) against the stated APR, EMI against the stated rate (spots flat-rate EMIs), unexplained deductions, GST, total interest, a row-by-row repayment schedule audit, and an RBI KFS checklist.

Samples and manual entry work with no setup and upload nothing.

## Compare offers
Add up to three offers (A, B, C), run the checks on each, then press **Compare offers**: calculated APR, EMI, amount received, total repaid, cost of borrowing, findings and foreclosure/penal charges side by side, with the best value marked. Cost of borrowing is only ranked when amounts and tenures are within 10% of each other; otherwise compare APR. "Compare all three" loads the built-in samples.

## Use your own Gemini key
For reading photos, PDFs and pasted text, a visitor can paste their own free key from Google AI Studio (Check tab, Upload or Paste, "Use your own Gemini key"). It is kept in that browser and sent only to Google, so your site needs no key and carries no quota or cost. "Remember on this device" stores it in localStorage; otherwise it lasts for the tab. Signing in with a Google account is not used: see the chat notes in the project history for why. Calling Gemini directly from a browser has not been tested here.

## Deploy on Netlify (step by step)
1. **Put the code on GitHub.** Create a new empty repository (private is fine). Unzip `kfscheck.zip`, open the repository page, choose Add file, Upload files, and drag in the *contents* of the unzipped folder (so `netlify.toml`, `web/`, `netlify/` and `package.json` sit at the top level, not inside an extra folder). Commit.
2. **Create the site.** In Netlify choose Add new project, Import an existing project, GitHub, and pick the repository. Leave the build command empty. Publish directory and functions are read from `netlify.toml` (`web`, and `netlify/functions` by default). Click Deploy.
3. **Open the site** (the `.netlify.app` address). Samples, manual entry and Compare work immediately with no setup.
4. **Choose how photo/PDF/text reading is paid for** (optional):
   - *Visitors bring their own key* (no setup): they paste a free Google AI Studio key under Upload or Paste. Nothing to configure.
   - *You provide the key:* Site configuration, Environment variables, add `GEMINI_API_KEY`, and also `KFS_ACCESS_CODE` (otherwise anyone with your link can spend your quota). Then Deploys, Trigger deploy, so the values apply.
5. **Test it:** run Try a sample, tick the confirmation box, Run checks, then Compare all three. If you set a key, upload a clear photo of a loan document.
6. **Rename and share:** Site configuration, Site details, Change site name (for example `kfscheck`). Share the link; it is public, so never put secrets in the code.
7. **Update later:** edit files on GitHub (or upload new ones) and Netlify redeploys on every commit.

Troubleshooting: a blank page usually means files were uploaded inside an extra folder (the repository root must contain `netlify.toml`). "AI extraction is not set up" is expected until you add a key or use your own. Function errors appear under Logs, Functions.

## The maths
The borrower receives the net amount (sanctioned amount minus fees, GST and upfront insurance) at time 0 and pays the EMI monthly. The monthly rate that equates the two is the IRR. A stated APR passes if it is within 0.25 percentage points of the nominal (`IRR x 12`) or effective (`(1+IRR)^12 - 1`) figure. See the Method page in the app for limits.

Not supported yet: step-up or step-down EMIs, moratoriums, broken first periods, multi-offer comparison. I could not open the RBI illustrative APR annex, so the exact RBI convention is unverified.

## Benchmark
`npm run benchmark` regenerates `web/benchmark.json` and `benchmark/REPORT.md`: 96 synthetic structured documents (30 clean, 66 with one injected error across 11 types). Documents and checker share assumptions, so near-perfect scores are expected. It is a regression test, not evidence of real-world accuracy, and it does not measure document reading. Next step: render synthetic KFS documents to PDF or images and measure extraction accuracy, then test on real documents.

## Extraction benchmark (reading accuracy)
`benchmark/extraction-set/` holds 24 synthetic KFS PDFs (8 clean, 8 medium, 8 rough: rotation, blur, noise, JPEG compression, low resolution) in two layouts, with ground truth in `docs.json`. 15 of them carry an injected error.
- `GEMINI_API_KEY=... npm run bench:extract` sends each PDF to Gemini and scores: per-field accuracy, repayment-schedule rows, whether injected errors are still found from the extracted values, false alarms on clean documents, and whether wrong values were highlighted "Check this". It writes `web/extraction-benchmark.json` (shown on the Benchmark page).
- `npm run bench:mock` runs the same pipeline with a simulated reader that makes random digit errors. It only proves the harness works; its numbers are not model results.
- `npm run bench:set` regenerates the PDFs (needs Python with Pillow and numpy).
Redeploy after a real run and the results appear on the Benchmark page. No real run has been done yet.

## Test
`npm test` (no network or dependencies needed).

## Source
RBI, Key Facts Statement for Loans and Advances, 15 April 2024: https://www.rbi.org.in/scripts/FS_Notification.aspx?Id=12663
